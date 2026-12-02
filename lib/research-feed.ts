export type ResearchKind = "paper" | "news"

export type ResearchFeedItem = {
  id: string
  kind: ResearchKind
  title: string
  authors: string
  venue: string
  /** Date label copied from the source. Year only when the record has no day. */
  publishedLabel: string
  url: string
}

/**
 * Hand-kept feed, newest first.
 * Copy the title, authors, venue, date, and URL from Crossref or the
 * article page. Do not add a summary or a finding.
 */
export const researchFeed: readonly ResearchFeedItem[] = [
  {
    id: "qing-ai-2026",
    kind: "paper",
    title: "Strong and brittle lithium dendrites",
    authors:
      "Qing Ai, Boyu Zhang, Xing Liu, Bongki Shin, Wenhua Guo, Guanhui Gao, Lihong Zhao, Xintong Weng, Qiyi Fang, Tianshu Zhai, Doug Steinbach, Yifan Zhu, Yifeng Liu, Fan Wang, Xiaoyin Tian, Hua Guo, Youtian Zhang, Xuan Zhao, Yimo Han, Ming Tang, Yan Yao, Ting Zhu, Huajian Gao, and Jun Lou",
    venue: "Science, 391, 1125–1129",
    publishedLabel: "12 Mar 2026",
    url: "https://doi.org/10.1126/science.adu9988",
  },
  {
    id: "rice-news-2026",
    kind: "news",
    title: "Thorny issue plaguing lithium-ion batteries laid bare in new study",
    authors: "",
    venue: "Rice News",
    publishedLabel: "12 Mar 2026",
    url: "https://news.rice.edu/news/2026/thorny-issue-plaguing-lithium-ion-batteries-laid-bare-new-study",
  },
  {
    id: "wasylowski-2024",
    kind: "paper",
    title:
      "Operando visualisation of lithium plating by ultrasound imaging of battery cells",
    authors:
      "David Wasylowski, Heinrich Ditler, Morian Sonnet, Tim Falkenstein, Luca Leogrande, Emanuel Ronge, Alexander Blömeke, Andreas Würsig, Florian Ringbeck, and Dirk Uwe Sauer",
    venue: "Nature Communications, 15, 10237",
    publishedLabel: "26 Nov 2024",
    url: "https://doi.org/10.1038/s41467-024-54319-6",
  },
  {
    id: "han-2019",
    kind: "paper",
    title:
      "High electronic conductivity as the origin of lithium dendrite formation within solid electrolytes",
    authors:
      "Fudong Han, Andrew S. Westover, Jie Yue, Xiulin Fan, Fei Wang, Miaofang Chi, Donovan N. Leonard, Nancy J. Dudney, Howard Wang, and Chunsheng Wang",
    venue: "Nature Energy, 4, 187–196",
    publishedLabel: "14 Jan 2019",
    url: "https://doi.org/10.1038/s41560-018-0312-z",
  },
  {
    id: "zachman-2018",
    kind: "paper",
    title:
      "Cryo-STEM mapping of solid-liquid interfaces and dendrites in lithium-metal batteries",
    authors:
      "Michael J. Zachman, Zhengyuan Tu, Snehashis Choudhury, Lynden A. Archer, and Lena F. Kourkoutis",
    venue: "Nature, 560, 345–349",
    publishedLabel: "2018",
    url: "https://doi.org/10.1038/s41586-018-0397-3",
  },
  {
    id: "wood-2016",
    kind: "paper",
    title:
      "Dendrites and Pits: Untangling the Complex Behavior of Lithium Metal Anodes through Operando Video Microscopy",
    authors:
      "Kevin N. Wood, Eric Kazyak, Alexander F. Chadwick, Kuan-Hung Chen, Ji-Guang Zhang, Katsuyo Thornton, and Neil P. Dasgupta",
    venue: "ACS Central Science, 2, 790–801",
    publishedLabel: "2016",
    url: "https://doi.org/10.1021/acscentsci.6b00260",
  },
  {
    id: "bai-2016",
    kind: "paper",
    title: "Transition of lithium growth mechanisms in liquid electrolytes",
    authors: "Peng Bai, Ju Li, Fikile R. Brushett, and Martin Z. Bazant",
    venue: "Energy & Environmental Science, 9, 3221–3229",
    publishedLabel: "2016",
    url: "https://doi.org/10.1039/C6EE01674J",
  },
  {
    id: "monroe-2005",
    kind: "paper",
    title:
      "The Impact of Elastic Deformation on Deposition Kinetics at Lithium/Polymer Interfaces",
    authors: "Charles Monroe and John Newman",
    venue: "Journal of The Electrochemical Society, 152, A396",
    publishedLabel: "2005",
    url: "https://doi.org/10.1149/1.1850854",
  },
]
