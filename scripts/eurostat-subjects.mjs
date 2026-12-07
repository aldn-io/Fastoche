/**
 * What eurostat.mjs asks about. Only the sentences are written here: figures, countries and years
 * come from Eurostat. `{y}` is the year.
 *
 * - `figure`: the answer is France's figure, the wrong ones are other countries'.
 * - `most`, `least`: the answer is a country, the wrong ones are clearly behind it.
 * Each is [level, French, English].
 *
 * `top` is how many of the leading countries may be the answer, 5 if it is not there.
 * `gap` is the smallest difference between the right answer and the others, in the unit's terms.
 */
export const SUBJECTS = [
  // Famille et logement
  {
    data: "yth_demo_030?sex=T",
    unit: "age",
    gap: 2,
    figure: [3, "En France, en {y}, à quel âge en moyenne quittait-on le domicile de ses parents ?", "In France in {y}, at what age did people leave their parents' home on average?"],
    most: [3, "En {y}, dans lequel de ces pays partait-on le plus tard de chez ses parents ?", "In {y}, in which of these countries did people leave their parents' home the latest?"],
    least: [3, "En {y}, dans lequel de ces pays partait-on le plus tôt de chez ses parents ?", "In {y}, in which of these countries did people leave their parents' home the earliest?"],
  },
  {
    data: "ilc_lvps08?sex=T&age=Y25-34",
    unit: "percent",
    figure: [2, "En France, en {y}, quel pourcentage des 25-34 ans vivait chez ses parents ?", "In France in {y}, what percentage of people aged 25 to 34 lived with their parents?"],
  },
  {
    data: "demo_nind?indic_de=FAGEMAR1",
    unit: "age",
    gap: 2,
    most: [4, "En {y}, dans lequel de ces pays les femmes se mariaient-elles le plus tard ?", "In {y}, in which of these countries did women first get married the latest?"],
    least: [4, "En {y}, dans lequel de ces pays les femmes se mariaient-elles le plus tôt ?", "In {y}, in which of these countries did women first get married the earliest?"],
  },
  {
    data: "demo_find?indic_de=AGEMOTH1",
    unit: "age",
    gap: 1,
    figure: [3, "En France, en {y}, à quel âge en moyenne les femmes avaient-elles leur premier enfant ?", "In France in {y}, at what age did women have their first child on average?"],
    most: [5, "En {y}, dans lequel de ces pays les femmes avaient-elles leur premier enfant le plus tard ?", "In {y}, in which of these countries did women have their first child the latest?"],
    least: [4, "En {y}, dans lequel de ces pays les femmes avaient-elles leur premier enfant le plus tôt ?", "In {y}, in which of these countries did women have their first child the earliest?"],
  },
  {
    data: "demo_find?indic_de=NMARPCT",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays y avait-il la plus grande part de bébés nés hors mariage ?", "In {y}, which of these countries had the largest share of babies born outside marriage?"],
    least: [3, "En {y}, dans lequel de ces pays y avait-il la plus petite part de bébés nés hors mariage ?", "In {y}, which of these countries had the smallest share of babies born outside marriage?"],
  },
  {
    data: "demo_find?indic_de=TOTFERRT",
    unit: "children",
    gap: 0.15,
    most: [5, "En {y}, dans lequel de ces pays les femmes avaient-elles le plus d'enfants ?", "In {y}, in which of these countries did women have the most children?"],
    least: [5, "En {y}, dans lequel de ces pays les femmes avaient-elles le moins d'enfants ?", "In {y}, in which of these countries did women have the fewest children?"],
  },
  // France's last figure is from 2016: asked for apart, so that the others stay recent.
  {
    data: "demo_ndivind?indic_de=DIVMARPCT",
    unit: "count",
    figure: [5, "En France, en {y}, combien y avait-il de divorces pour 100 mariages ?", "In France in {y}, how many divorces were there for every 100 marriages?"],
  },
  {
    data: "demo_ndivind?indic_de=DIVMARPCT",
    unit: "count",
    most: [5, "En {y}, dans lequel de ces pays y avait-il le plus de divorces pour 100 mariages ?", "In {y}, which of these countries had the most divorces for every 100 marriages?"],
    least: [5, "En {y}, dans lequel de ces pays y avait-il le moins de divorces pour 100 mariages ?", "In {y}, which of these countries had the fewest divorces for every 100 marriages?"],
  },
  {
    data: "ilc_lvho02?rskpovth=TOTAL&hhcomp=TOTAL&tenure=OWN",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays était-on le plus souvent propriétaire de son logement ?", "In {y}, in which of these countries were people most likely to own their home?"],
    least: [4, "En {y}, dans lequel de ces pays était-on le moins souvent propriétaire de son logement ?", "In {y}, in which of these countries were people least likely to own their home?"],
  },
  {
    data: "ilc_lvph02?hhcomp=A1",
    unit: "percent",
    most: [3, "En {y}, dans lequel de ces pays y avait-il la plus grande part de logements occupés par une seule personne ?", "In {y}, which of these countries had the largest share of one-person households?"],
  },
  {
    data: "ilc_lvho01?rskpovth=TOTAL&deg_urb=TOTAL&building=FLAT",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage de la population vivait en appartement ?", "In France in {y}, what percentage of the population lived in a flat?"],
    most: [4, "En {y}, dans lequel de ces pays vivait-on le plus souvent en appartement ?", "In {y}, in which of these countries were people most likely to live in a flat?"],
    least: [3, "En {y}, dans lequel de ces pays vivait-on le moins souvent en appartement ?", "In {y}, in which of these countries were people least likely to live in a flat?"],
  },
  // Population
  {
    data: "demo_pjanind?indic_de=MEDAGEPOP",
    unit: "age",
    gap: 2,
    figure: [4, "En {y}, la moitié des habitants de la France avait plus de… quel âge ?", "In {y}, half of the people in France were older than what age?"],
    most: [2, "En {y}, lequel de ces pays avait la population la plus âgée ?", "In {y}, which of these countries had the oldest population?"],
    least: [3, "En {y}, lequel de ces pays avait la population la plus jeune ?", "In {y}, which of these countries had the youngest population?"],
  },
  {
    data: "demo_mlexpec?age=Y_LT1&sex=T",
    unit: "age",
    gap: 1.5,
    most: [3, "En {y}, dans lequel de ces pays vivait-on le plus longtemps ?", "In {y}, in which of these countries did people live the longest?"],
    least: [2, "En {y}, dans lequel de ces pays vivait-on le moins longtemps ?", "In {y}, in which of these countries did people live the shortest lives?"],
  },
  // Internet
  {
    data: "isoc_ci_ac_i?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUSNET",
    unit: "percent",
    most: [3, "En {y}, dans lequel de ces pays utilisait-on le plus les réseaux sociaux ?", "In {y}, in which of these countries were people most likely to use social media?"],
    least: [4, "En {y}, dans lequel de ces pays utilisait-on le moins les réseaux sociaux ?", "In {y}, in which of these countries were people least likely to use social media?"],
  },
  {
    data: "isoc_ci_ac_i?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUBK",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 16-74 ans consultait sa banque sur internet ?", "In France in {y}, what percentage of people aged 16 to 74 used online banking?"],
    least: [2, "En {y}, dans lequel de ces pays consultait-on le moins sa banque sur internet ?", "In {y}, in which of these countries were people least likely to use online banking?"],
  },
  {
    data: "isoc_ci_ac_i?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUSELL",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16-74 ans avait vendu quelque chose sur internet en trois mois ?", "In France in {y}, what percentage of people aged 16 to 74 had sold something online in the last three months?"],
    most: [3, "En {y}, dans lequel de ces pays vendait-on le plus ses affaires sur internet ?", "In {y}, in which of these countries were people most likely to sell things online?"],
  },
  {
    data: "isoc_ci_ac_i?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUJOB",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 16-74 ans avait cherché du travail sur internet en trois mois ?", "In France in {y}, what percentage of people aged 16 to 74 had looked for a job online in the last three months?"],
  },
  {
    data: "isoc_ci_ac_i?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUNW1",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16-74 ans lisait les nouvelles sur internet ?", "In France in {y}, what percentage of people aged 16 to 74 read the news online?"],
  },
  {
    data: "isoc_ec_ibgs?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_BFLMS2",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 16-74 ans payait un abonnement de films, de séries ou de sport en streaming ?", "In France in {y}, what percentage of people aged 16 to 74 paid for a film, series or sports streaming service?"],
    most: [4, "En {y}, dans lequel de ces pays payait-on le plus souvent un abonnement de films ou de séries en streaming ?", "In {y}, in which of these countries were people most likely to pay for film or series streaming?"],
  },
  {
    data: "isoc_ec_ibgs?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_BMUSS2",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 16-74 ans payait un abonnement de musique en streaming ?", "In France in {y}, what percentage of people aged 16 to 74 paid for music streaming?"],
    most: [3, "En {y}, dans lequel de ces pays payait-on le plus souvent un abonnement de musique en streaming ?", "In {y}, in which of these countries were people most likely to pay for music streaming?"],
  },
  {
    data: "isoc_ec_ibgs?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_BBOOKNLS2",
    unit: "percent",
    most: [5, "En {y}, dans lequel de ces pays payait-on le plus souvent un abonnement à un journal en ligne ?", "In {y}, in which of these countries were people most likely to pay for an online newspaper?"],
  },
  {
    data: "isoc_ec_ibgs?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_BTICK2",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16-74 ans avait acheté un billet de spectacle, de cinéma ou de match sur internet en trois mois ?", "In France in {y}, what percentage of people aged 16 to 74 had bought event tickets online in the last three months?"],
  },
  {
    data: "isoc_ai_iaiu?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUAI",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays utilisait-on le plus les IA comme ChatGPT ?", "In {y}, in which of these countries were people most likely to use AI tools like ChatGPT?"],
    least: [4, "En {y}, dans lequel de ces pays utilisait-on le moins les IA comme ChatGPT ?", "In {y}, in which of these countries were people least likely to use AI tools like ChatGPT?"],
  },
  {
    data: "isoc_ai_iaiu?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IUAIWP",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16-74 ans utilisait une IA comme ChatGPT pour son travail ?", "In France in {y}, what percentage of people aged 16 to 74 used an AI tool like ChatGPT for work?"],
  },
  {
    data: "isoc_iiot_use?ind_type=IND_TOTAL&unit=PC_IND&indic_is=I_IOT_DCS",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16-74 ans portait une montre, un bracelet ou un autre accessoire connecté ?", "In France in {y}, what percentage of people aged 16 to 74 wore a smart watch, fitness band or other connected accessory?"],
    most: [4, "En {y}, dans lequel de ces pays portait-on le plus souvent une montre ou un bracelet connecté ?", "In {y}, in which of these countries were people most likely to wear a smart watch or fitness band?"],
  },
  // Santé et habitudes
  {
    data: "sdg_03_30?sex=T&age=Y_GE15",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 15 ans et plus fumait ?", "In France in {y}, what percentage of people aged 15 and over smoked?"],
    most: [3, "En {y}, dans lequel de ces pays y avait-il la plus grande part de fumeurs ?", "In {y}, which of these countries had the largest share of smokers?"],
    least: [2, "En {y}, dans lequel de ces pays y avait-il la plus petite part de fumeurs ?", "In {y}, which of these countries had the smallest share of smokers?"],
  },
  {
    data: "hlth_ehis_al1e?frequenc=DAY&isced11=TOTAL&sex=T&age=TOTAL",
    unit: "percent",
    gap: 4,
    figure: [4, "En France, en {y}, quel pourcentage des 15 ans et plus buvait de l'alcool tous les jours ?", "In France in {y}, what percentage of people aged 15 and over drank alcohol every day?"],
    most: [3, "En {y}, dans lequel de ces pays buvait-on le plus souvent de l'alcool tous les jours ?", "In {y}, in which of these countries were people most likely to drink alcohol every day?"],
  },
  {
    data: "hlth_ehis_al1e?frequenc=NVR_NM12&isced11=TOTAL&sex=T&age=TOTAL",
    unit: "percent",
    gap: 6,
    figure: [4, "En France, en {y}, quel pourcentage des 15 ans et plus n'avait pas bu une goutte d'alcool en un an ?", "In France in {y}, what percentage of people aged 15 and over had not drunk any alcohol in a year?"],
  },
  {
    data: "hlth_ehis_fv3e?n_portion=GE5&isced11=TOTAL&sex=T&age=TOTAL",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 15 ans et plus mangeait vraiment cinq fruits et légumes par jour ?", "In France in {y}, what percentage of people aged 15 and over really ate five fruit and vegetables a day?"],
    most: [4, "En {y}, dans lequel de ces pays mangeait-on le plus souvent cinq fruits et légumes par jour ?", "In {y}, in which of these countries were people most likely to eat five fruit and vegetables a day?"],
    least: [5, "En {y}, dans lequel de ces pays mangeait-on le moins souvent cinq fruits et légumes par jour ?", "In {y}, in which of these countries were people least likely to eat five fruit and vegetables a day?"],
  },
  {
    data: "hlth_ehis_fv7e?frequenc=GE1D&isced11=TOTAL&sex=T&age=TOTAL",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays buvait-on le plus souvent du soda tous les jours ?", "In {y}, in which of these countries were people most likely to drink sugary soft drinks every day?"],
  },
  {
    data: "hlth_ehis_pe3e?physact=MV_CYCL_GET&isced11=TOTAL&sex=T&age=TOTAL",
    unit: "percent",
    top: 1,
    figure: [3, "En France, en {y}, quel pourcentage des 15 ans et plus se déplaçait à vélo au moins une fois par semaine ?", "In France in {y}, what percentage of people aged 15 and over cycled to get around at least once a week?"],
    most: [1, "En {y}, dans lequel de ces pays se déplaçait-on le plus à vélo ?", "In {y}, in which of these countries were people most likely to cycle to get around?"],
    least: [4, "En {y}, dans lequel de ces pays se déplaçait-on le moins à vélo ?", "In {y}, in which of these countries were people least likely to cycle to get around?"],
  },
  {
    data: "hlth_silc_10?levels=VG_G&quant_inc=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays se disait-on le plus souvent en bonne santé ?", "In {y}, in which of these countries were people most likely to say they were in good health?"],
  },
  {
    data: "ilc_pw01?isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "rating",
    gap: 0.4,
    most: [5, "En {y}, dans lequel de ces pays était-on le plus content de sa vie ?", "In {y}, in which of these countries were people the most satisfied with their life?"],
    least: [4, "En {y}, dans lequel de ces pays était-on le moins content de sa vie ?", "In {y}, in which of these countries were people the least satisfied with their life?"],
  },
  // Temps libre
  {
    data: "tour_dem_totot?duration=N_GE1&c_dest=WORLD&unit=PC_POP",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage des 15 ans et plus était parti en voyage au moins une nuit ?", "In France in {y}, what percentage of people aged 15 and over took a trip of at least one night?"],
    least: [3, "En {y}, dans lequel de ces pays partait-on le moins en voyage ?", "In {y}, in which of these countries were people least likely to take a trip?"],
  },
  {
    data: "ilc_mdes02?hhcomp=TOTAL&rskpovth=TOTAL",
    unit: "percent",
    figure: [3, "En France, en {y}, quel pourcentage de la population ne pouvait pas se payer une semaine de vacances ?", "In France in {y}, what percentage of the population could not afford a week's holiday?"],
    most: [3, "En {y}, dans lequel de ces pays avait-on le plus de mal à se payer une semaine de vacances ?", "In {y}, in which of these countries were people least able to afford a week's holiday?"],
  },
  {
    data: "ilc_scp03?frequenc=GE1&acl00=AC521&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16 ans et plus était allé au cinéma dans l'année ?", "In France in {y}, what percentage of people aged 16 and over had been to the cinema in the last year?"],
    most: [4, "En {y}, dans lequel de ces pays allait-on le plus souvent au cinéma au moins une fois par an ?", "In {y}, in which of these countries were people most likely to go to the cinema at least once a year?"],
  },
  {
    data: "ilc_scp03?frequenc=GE1&acl00=AC525&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16 ans et plus était allé voir du sport sur place dans l'année ?", "In France in {y}, what percentage of people aged 16 and over had been to a live sports event in the last year?"],
    most: [4, "En {y}, dans lequel de ces pays allait-on le plus voir du sport sur place ?", "In {y}, in which of these countries were people most likely to go to a live sports event?"],
  },
  {
    data: "ilc_scp07?frequenc=NM12&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    figure: [5, "En France, en {y}, quel pourcentage des 16 ans et plus n'avait pratiqué aucune activité artistique dans l'année ?", "In France in {y}, what percentage of people aged 16 and over had done no artistic activity in the last year?"],
  },
  {
    data: "ilc_scp27?n_book=0&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16 ans et plus n'avait lu aucun livre dans l'année ?", "In France in {y}, what percentage of people aged 16 and over had not read a single book in the last year?"],
    most: [4, "En {y}, dans lequel de ces pays y avait-il la plus grande part de gens qui ne lisaient aucun livre ?", "In {y}, which of these countries had the largest share of people who read no books?"],
    least: [4, "En {y}, dans lequel de ces pays y avait-il la plus petite part de gens qui ne lisaient aucun livre ?", "In {y}, which of these countries had the smallest share of people who read no books?"],
  },
  {
    data: "ilc_scp09?frequenc=DAY&pers_cat=FRD&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays voyait-on le plus souvent ses amis tous les jours ?", "In {y}, in which of these countries were people most likely to get together with friends every day?"],
  },
  {
    data: "ilc_scp19?acl00=AC41A&isced11=TOTAL&sex=T&age=Y_GE16",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 16 ans et plus était bénévole dans une association ou un autre organisme ?", "In France in {y}, what percentage of people aged 16 and over volunteered for a charity or other organisation?"],
  },
  {
    data: "tus_00age?unit=TIME_SP&sex=T&age=TOTAL&acl00=AC02",
    unit: "time",
    gap: 15,
    figure: [2, "En France, en {y}, combien de temps par jour passait-on à manger et à boire ?", "In France in {y}, how long did people spend eating and drinking each day?"],
    most: [3, "Vers {y}, dans lequel de ces pays passait-on le plus de temps à manger et à boire ?", "Around {y}, in which of these countries did people spend the most time eating and drinking?"],
  },
  {
    data: "tus_00age?unit=TIME_SP&sex=T&age=TOTAL&acl00=AC82",
    unit: "time",
    gap: 10,
    figure: [5, "En France, en {y}, combien de temps par jour passait-on devant la télé et les vidéos ?", "In France in {y}, how long did people spend watching TV and videos each day?"],
  },
  // Études et travail
  {
    data: "edat_lfse_03?sex=T&age=Y25-34&isced11=ED5-8",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des 25-34 ans avait un diplôme du supérieur ?", "In France in {y}, what percentage of people aged 25 to 34 had a higher education degree?"],
    most: [4, "En {y}, dans lequel de ces pays les 25-34 ans avaient-ils le plus souvent un diplôme du supérieur ?", "In {y}, in which of these countries were people aged 25 to 34 most likely to have a higher education degree?"],
    least: [4, "En {y}, dans lequel de ces pays les 25-34 ans avaient-ils le moins souvent un diplôme du supérieur ?", "In {y}, in which of these countries were people aged 25 to 34 least likely to have a higher education degree?"],
  },
  {
    data: "edat_aes_l21?age=Y25-64&n_lang=0&sex=T",
    unit: "percent",
    most: [3, "En {y}, dans lequel de ces pays y avait-il la plus grande part de gens ne connaissant aucune langue étrangère ?", "In {y}, which of these countries had the largest share of people who knew no foreign language?"],
    least: [3, "En {y}, dans lequel de ces pays y avait-il la plus petite part de gens ne connaissant aucune langue étrangère ?", "In {y}, which of these countries had the smallest share of people who knew no foreign language?"],
  },
  {
    data: "lfsi_dwl_a?sex=T",
    unit: "years",
    gap: 2,
    figure: [4, "En France, en {y}, combien de temps devait durer en moyenne une vie de travail ?", "In France in {y}, how long was an average working life expected to last?"],
    most: [4, "En {y}, dans lequel de ces pays la vie de travail était-elle la plus longue ?", "In {y}, in which of these countries was working life the longest?"],
    least: [5, "En {y}, dans lequel de ces pays la vie de travail était-elle la plus courte ?", "In {y}, in which of these countries was working life the shortest?"],
  },
  {
    data: "lfsa_ewhun2?nace_r2=TOTAL&wstatus=EMP&worktime=TOTAL&age=Y20-64&sex=T",
    unit: "hours",
    gap: 2,
    most: [3, "En {y}, dans lequel de ces pays travaillait-on le plus d'heures par semaine ?", "In {y}, in which of these countries did people work the most hours a week?"],
    least: [5, "En {y}, dans lequel de ces pays travaillait-on le moins d'heures par semaine ?", "In {y}, in which of these countries did people work the fewest hours a week?"],
  },
  {
    data: "lfsi_pt_a?wstatus=EMP_PT&sex=T&age=Y20-64&unit=PC_EMP",
    unit: "percent",
    figure: [4, "En France, en {y}, quel pourcentage des travailleurs de 20 à 64 ans était à temps partiel ?", "In France in {y}, what percentage of workers aged 20 to 64 were part-time?"],
    most: [4, "En {y}, dans lequel de ces pays travaillait-on le plus souvent à temps partiel ?", "In {y}, in which of these countries were people most likely to work part-time?"],
  },
  {
    data: "lfsa_ehomp?sex=T&frequenc=USU&age=Y20-64&wstatus=EMP",
    unit: "percent",
    most: [4, "En {y}, dans lequel de ces pays travaillait-on le plus souvent à la maison ?", "In {y}, in which of these countries were people most likely to work from home?"],
  },
  {
    data: "earn_gr_gpgr2?nace_r2=B-S_X_O",
    unit: "percent",
    gap: 5,
    figure: [4, "En France, en {y}, de quel pourcentage le salaire horaire moyen des femmes était-il plus bas que celui des hommes ?", "In France in {y}, by what percentage was women's average hourly pay lower than men's?"],
    least: [5, "En {y}, dans lequel de ces pays l'écart de salaire entre femmes et hommes était-il le plus petit ?", "In {y}, in which of these countries was the pay gap between women and men the smallest?"],
  },
  // Voitures et poubelles
  {
    data: "road_eqs_carhab?unit=NR",
    unit: "count",
    gap: 60,
    figure: [5, "En France, en {y}, combien y avait-il de voitures pour 1000 habitants ?", "In France in {y}, how many cars were there for every 1,000 people?"],
    most: [4, "En {y}, dans lequel de ces pays y avait-il le plus de voitures par habitant ?", "In {y}, which of these countries had the most cars per person?"],
  },
  {
    data: "env_wasmun?wst_oper=GEN&unit=KG_HAB",
    unit: "kilos",
    gap: 70,
    figure: [5, "En France, en {y}, quel poids de déchets ménagers y avait-il par habitant ?", "In France in {y}, how much household waste was there per person?"],
    most: [5, "En {y}, dans lequel de ces pays y avait-il le plus de déchets ménagers par habitant ?", "In {y}, which of these countries had the most household waste per person?"],
  },
];
