#!/usr/bin/env node
/**
 * The game in Kubernetes; see README.md.
 *   npm run k8s:ghcr               the image pull secret, from a read:packages token on stdin
 *   npm run k8s:deployer -- <file> a kubeconfig for an account that may only roll the game out
 *   npm run k8s:deploy -- [tag]    deploy/k8s with that image tag, or the running one
 *   npm run k8s:follow             the newest build on GHCR, if not running: its commit, then deploy
 * They act on kubectl's current context (KUBE_CONTEXT to pick another). Node built-ins only, so
 * they run from a plain clone, without npm install.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { newestBuild } from "./image-tags.mjs";

const IMAGE = "ghcr.io/aldn-io/fastoche";
const NAMESPACE = "fastoche";
/** The pod annotation that holds the rollout time (deploy/k8s/deployment.yaml). */
const STAMP = "fastoche/deployed-at";
/** The account that rolls the game out (npm run k8s:deployer). */
const DEPLOYER = "deployer";

const CONTEXT = process.env.KUBE_CONTEXT;
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { stdio: ["pipe", "inherit", "inherit"], ...opts });
const read = (cmd, args) =>
  execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const kube = (args) => (CONTEXT ? ["--context", CONTEXT, ...args] : args);
const kubectl = (args, opts) => run("kubectl", kube(args), opts);
const kubectlRead = (args) => read("kubectl", kube(args));
const exists = (kind, name, namespace) => {
  try {
    kubectlRead(["get", kind, name, "-n", namespace]);
    return true;
  } catch {
    return false;
  }
};
const apply = (object) => kubectl(["apply", "-f", "-"], { input: JSON.stringify(object) });
const namespace = () => kubectl(["apply", "-f", "deploy/k8s/namespace.yaml"]);

/**
 * Writes a secret through stdin: its values never show in `ps` or land in a file. Replaced whole,
 * not applied, so no plaintext copy stays in the last-applied annotation.
 */
function applySecret(name, stringData, type = "Opaque") {
  const secret = {
    apiVersion: "v1",
    kind: "Secret",
    type,
    metadata: { name, namespace: NAMESPACE },
    stringData,
  };
  const verb = exists("secret", name, NAMESPACE) ? "replace" : "create";
  kubectl([verb, "-f", "-"], { input: JSON.stringify(secret) });
}

/** A key of a secret, decoded, for this script only: never printed. */
function secretValue(name, key) {
  const jsonpath = `jsonpath={.data.${key.replaceAll(".", "\\.")}}`;
  const b64 = kubectlRead(["get", "secret", name, "-n", NAMESPACE, "-o", jsonpath]);
  if (!b64) throw new Error(`No ${key} in secret ${NAMESPACE}/${name}`);
  return Buffer.from(b64, "base64").toString("utf8");
}

/** The image the Deployment runs now, or "" before the first rollout. */
function runningImage() {
  if (!exists("deployment", "web", NAMESPACE)) return "";
  return kubectlRead([
    "get",
    "deployment/web",
    "-n",
    NAMESPACE,
    "-o",
    "jsonpath={.spec.template.spec.containers[0].image}",
  ]);
}

/** The GitHub account a token belongs to: GHCR wants its name with the token. */
async function githubLogin(token) {
  const res = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "fastoche-k8s" },
  });
  if (!res.ok) throw new Error(`GitHub refused the token (HTTP ${res.status})`);
  return (await res.json()).login;
}

/** The pull secret for the image (deploy/k8s/deployment.yaml), from a read:packages token. */
async function ghcr() {
  const token = readFileSync(0, "utf8").trim();
  if (!token) throw new Error("Pipe a GitHub token with read:packages only: ... | npm run k8s:ghcr");
  const user = await githubLogin(token);
  const auth = Buffer.from(`${user}:${token}`).toString("base64");
  namespace();
  applySecret(
    "ghcr",
    {
      ".dockerconfigjson": JSON.stringify({
        auths: { "ghcr.io": { username: user, password: token, auth } },
      }),
    },
    "kubernetes.io/dockerconfigjson",
  );
  console.log(`Secret ${NAMESPACE}/ghcr`);
}

/**
 * The account that rolls the game out (k8s:follow): in the game's namespace only, it may update
 * the Deployment and the Service and follow the rollout; no secrets. Its kubeconfig goes to the
 * given file (readable by its owner only).
 */
function deployer() {
  const file = process.argv[3];
  if (!file) throw new Error("Give the kubeconfig's path: npm run k8s:deployer -- <file>");
  namespace();
  const metadata = { name: DEPLOYER, namespace: NAMESPACE };
  apply({ apiVersion: "v1", kind: "ServiceAccount", metadata });
  apply({
    apiVersion: "rbac.authorization.k8s.io/v1",
    kind: "Role",
    metadata,
    rules: [
      {
        apiGroups: ["apps"],
        resources: ["deployments"],
        verbs: ["get", "list", "watch", "create", "patch", "update"],
      },
      { apiGroups: ["apps"], resources: ["replicasets"], verbs: ["get", "list", "watch"] },
      {
        apiGroups: [""],
        resources: ["services"],
        verbs: ["get", "list", "create", "patch", "update"],
      },
      { apiGroups: [""], resources: ["pods"], verbs: ["get", "list", "watch"] },
    ],
  });
  apply({
    apiVersion: "rbac.authorization.k8s.io/v1",
    kind: "RoleBinding",
    metadata,
    roleRef: { apiGroup: "rbac.authorization.k8s.io", kind: "Role", name: DEPLOYER },
    subjects: [{ kind: "ServiceAccount", name: DEPLOYER, namespace: NAMESPACE }],
  });
  // A token that does not expire; deleting this secret revokes it.
  apply({
    apiVersion: "v1",
    kind: "Secret",
    type: "kubernetes.io/service-account-token",
    metadata: {
      name: `${DEPLOYER}-token`,
      namespace: NAMESPACE,
      annotations: { "kubernetes.io/service-account.name": DEPLOYER },
    },
  });
  kubectl([
    "wait",
    "-n",
    NAMESPACE,
    `secret/${DEPLOYER}-token`,
    "--for=jsonpath={.data.token}",
    "--timeout=30s",
  ]);
  const token = secretValue(`${DEPLOYER}-token`, "token");

  // The cluster's address and CA, from the current context (only those leave this function).
  const { clusters } = JSON.parse(
    kubectlRead(["config", "view", "--minify", "--raw", "-o", "json"]),
  );
  const { server, "certificate-authority-data": ca } = clusters[0].cluster;
  const kubeconfig = {
    apiVersion: "v1",
    kind: "Config",
    clusters: [{ name: "cluster", cluster: { server, "certificate-authority-data": ca } }],
    users: [{ name: DEPLOYER, user: { token } }],
    contexts: [
      { name: DEPLOYER, context: { cluster: "cluster", user: DEPLOYER, namespace: NAMESPACE } },
    ],
    "current-context": DEPLOYER,
  };
  writeFileSync(file, JSON.stringify(kubeconfig, null, 2), { mode: 0o600 });
  console.log(`${file}: ${NAMESPACE}/${DEPLOYER} on ${server}`);
}

/**
 * deploy/k8s with the image tag given (main-<run>-<sha>), or the running one, stamped with the
 * time of this rollout (shown at /version); waits for the rollout and, when the new version does
 * not come up within 5 minutes, puts the previous one back.
 */
function deploy() {
  const tag = process.argv[3] || runningImage().split(":")[1];
  if (!tag) throw new Error("Give a tag: npm run k8s:deploy -- main-<run>-<sha>");
  if (!/^[\w][\w.-]{0,127}$/.test(tag)) throw new Error(`Not an image tag: ${tag}`);

  const image = new RegExp(`^(\\s*image: )${IMAGE.replaceAll(".", "\\.")}(:\\S+)?$`, "m");
  const stamp = new RegExp(`^(\\s*${STAMP.replaceAll(".", "\\.")}: ).*$`, "m");
  const manifests = read("kubectl", ["kustomize", "deploy/k8s"]);
  if (!image.test(manifests)) throw new Error(`No ${IMAGE} in deploy/k8s`);
  if (!stamp.test(manifests)) throw new Error(`No ${STAMP} in deploy/k8s`);
  const input = manifests
    .replace(image, `$1${IMAGE}:${tag}`)
    .replace(stamp, `$1"${new Date().toISOString()}"`);
  kubectl(["apply", "-f", "-"], { input });
  try {
    kubectl(["rollout", "status", "deployment/web", "-n", NAMESPACE, "--timeout=5m"]);
  } catch (error) {
    try {
      kubectl(["rollout", "undo", "deployment/web", "-n", NAMESPACE]);
    } catch {
      // The first rollout has nothing to go back to.
    }
    throw error;
  }
  console.log(`${IMAGE}:${tag} is running`);
}

/**
 * Next to the cluster, every minute (README.md): the newest build CI pushed to GHCR, if it
 * is not the one running, is checked out in this working copy (a clone of the repository: its
 * manifests and this script as they were for that build) and rolled out by `deploy`. Reads GHCR
 * with a read:packages token (the file GHCR_TOKEN_FILE); silent when there is nothing to do.
 */
async function follow() {
  const file = process.env.GHCR_TOKEN_FILE;
  const token = file ? readFileSync(file, "utf8").trim() : "";
  if (!token) throw new Error("GHCR_TOKEN_FILE: a file with a read:packages token");
  const name = IMAGE.replace(/^ghcr\.io\//, "");

  const basic = Buffer.from(`${await githubLogin(token)}:${token}`).toString("base64");
  const auth = await fetch(`https://ghcr.io/token?service=ghcr.io&scope=repository:${name}:pull`, {
    headers: { Authorization: `Basic ${basic}` },
  });
  if (!auth.ok) throw new Error(`GHCR refused the token (HTTP ${auth.status})`);
  const { token: pull } = await auth.json();
  const res = await fetch(`https://ghcr.io/v2/${name}/tags/list?n=1000`, {
    headers: { Authorization: `Bearer ${pull}` },
  });
  if (res.status === 404) return; // no build pushed yet
  if (!res.ok) throw new Error(`GHCR tags of ${IMAGE}: HTTP ${res.status}`);
  const newest = newestBuild((await res.json()).tags ?? []);
  if (!newest) return;

  const running = runningImage();
  if (running === `${IMAGE}:${newest.tag}`) return;

  console.log(`${new Date().toISOString()} ${running || "nothing"} -> ${newest.tag}`);
  run("git", ["fetch", "--quiet", "origin", "main"]);
  run("git", ["checkout", "--quiet", "--detach", newest.sha]);
  run(process.execPath, ["scripts/k8s.mjs", "deploy", newest.tag]);
}

const commands = { ghcr, deployer, deploy, follow };
const command = commands[process.argv[2]];
if (!command) {
  console.error(`Usage: node scripts/k8s.mjs ${Object.keys(commands).join("|")}`);
  process.exit(1);
}
await command();
