import { indexExpansionPacks } from './expandedPacks.ts';

export const MUSEUM_EXPANSION = indexExpansionPacks([
  [
    {
      id: 'museum-aristotle-categories', category: '哲学', prompt: '写出亚里士多德《范畴篇》十范畴中的一项。',
      helper: '可写中文通译或英文名。书中的例子不算范畴名。',
      reference: 'https://plato.stanford.edu/entries/aristotle-logic/',
      terms: '实体|本体|Substance；数量|量|Quantity；性质|质|Qualities|Quality；关系|相对|Relatives|Relation；地点|何处|Place|Where；时间|何时|Time|When；姿态|所处姿势|姿势|Position；具有|所有|拥有|Having|State；动作|施动|主动|Action|Doing；受动|被动|遭受|Affection|Passion|Being acted upon',
    },
    {
      id: 'museum-near-east-language', category: '语言史', prompt: '写一种在古代近东留下文献的语言。',
      helper: '写语言名。可以来自两河流域、地中海东岸、安纳托利亚或伊朗。',
      reference: 'https://oracc.museum.upenn.edu/',
      terms: '苏美尔语|苏美语|Sumerian；阿卡德语|阿卡得语|Akkadian；古埃及语|Egyptian|Ancient Egyptian；赫梯语|赫梯文|Hittite；阿拉米语|阿拉姆语|亚兰语|Aramaic；腓尼基语|Phoenician；乌加里特语|烏加里特語|Ugaritic；古希伯来语|圣经希伯来语|Biblical Hebrew；古波斯语|Old Persian；埃兰语|伊兰语|Elamite；胡里安语|胡里语|Hurrian；卢维语|卢维亚语|Luwian；乌拉尔图语|Urartian；哈梯语|Hattic；巴比伦语|Babylonian；亚述语|Assyrian',
    },
    {
      id: 'museum-saturn-major-moon', category: '天文学', prompt: '写出传统上列为土星七大卫星的一颗。',
      helper: '可写中文编号、译名或英文名。',
      reference: 'https://science.nasa.gov/saturn/moons/',
      terms: '泰坦|Titan|土卫六|土衛六；恩克拉多斯|Enceladus|土卫二|土衛二；米马斯|Mimas|土卫一|土衛一；忒堤斯|Tethys|土卫三|土衛三；狄俄涅|Dione|土卫四|土衛四；瑞亚|Rhea|土卫五|土衛五；伊阿珀托斯|伊阿佩托斯|Iapetus|土卫八|土衛八',
    },
    {
      id: 'museum-amino-acid', category: '生物化学', prompt: '写一种标准遗传密码编码的二十种氨基酸。',
      helper: '可用中文名、英文名、三字母或一字母代号。',
      reference: 'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi',
      terms: '甘氨酸|Glycine|Gly|G；丙氨酸|Alanine|Ala|A；赖氨酸|Lysine|Lys|K；亮氨酸|Leucine|Leu|L；缬氨酸|Valine|Val|V；色氨酸|Tryptophan|Trp|W；谷氨酸|Glutamic acid|Glu|E；蛋氨酸|甲硫氨酸|Methionine|Met|M；半胱氨酸|Cysteine|Cys|C；组氨酸|Histidine|His|H；苯丙氨酸|Phenylalanine|Phe|F；精氨酸|Arginine|Arg|R；苏氨酸|Threonine|Thr|T；丝氨酸|Serine|Ser|S；酪氨酸|Tyrosine|Tyr|Y；异亮氨酸|Isoleucine|Ile|I；脯氨酸|Proline|Pro|P；天冬氨酸|Aspartic acid|Asp|D；天冬酰胺|Asparagine|Asn|N；谷氨酰胺|Glutamine|Gln|Q',
    },
    {
      id: 'museum-fieldwork-books', category: '人类学史', prompt: '写一部 1950 年以前出版、以田野调查为基础的经典民族志。',
      helper: '可写常用中文译名或原书名，作者姓名不算书名。',
      reference: 'https://ehrafworldcultures.yale.edu/cultures/ol06/documents/001',
      terms: '西太平洋的航海者|西太平洋上的航海者|西太平洋的阿尔戈英雄|Argonauts of the Western Pacific；萨摩亚人的成年|萨摩亚人的成人|Coming of Age in Samoa；努尔人|努尔族|The Nuer；我们蒂科皮亚人|我们，蒂科皮亚人|We, the Tikopia|We the Tikopia；纳文|纳文仪式|Naven；面向肯尼亚山|面对肯尼亚山|Facing Mount Kenya；安达曼岛民|安达曼群岛的岛民|The Andaman Islanders；中部爱斯基摩人|The Central Eskimo；夸扣特尔人的民族学|Ethnology of the Kwakiutl；美拉尼西亚社会的犯罪与习俗|原始社会的犯罪与习俗|Crime and Custom in Savage Society',
    },
    {
      id: 'museum-ancient-olympics', category: '古典史', prompt: '写一种古代奥林匹克运动会曾经举行的竞赛。',
      helper: '可写大项、具体赛跑或古代五项中的子项目。',
      reference: 'https://www.olympics.com/ioc/faq/history-and-origin-of-the-games/which-sports-were-on-the-programme-of-the-ancient-olympic-games',
      terms: '摔跤|角力；赛跑|短跑|斯塔迪翁赛跑；拳击|古代拳击；标枪|投标枪；铁饼|掷铁饼；跳远；古代五项|五项全能|古五项；战车赛|四马战车赛|双马战车赛；骑马比赛|赛马；潘克拉辛|潘克拉提翁|混合格斗|Pankration；武装赛跑|持盾赛跑|负重赛跑；折返赛跑|双程赛跑|Diaulos；长跑|多利科斯赛跑|Dolichos',
    },
    {
      id: 'museum-igneous-rock', category: '地球科学', prompt: '写一种火成岩。',
      helper: '侵入岩和喷出岩都可以。',
      reference: 'https://www.usgs.gov/faqs/what-are-igneous-rocks',
      terms: '花岗岩|Granite；玄武岩|Basalt；黑曜岩|黑曜石|Obsidian；安山岩|Andesite；流纹岩|Rhyolite；辉长岩|Gabbro；闪长岩|Diorite；浮岩|浮石|Pumice；英安岩|Dacite；石英闪长岩|Quartz diorite；花岗闪长岩|Granodiorite；正长岩|Syenite；粗面岩|Trachyte；橄榄岩|Peridotite；苦橄岩|Picrite；辉绿岩|Diabase|Dolerite；金伯利岩|Kimberlite；斑岩|Porphyry；石英正长岩；火山渣|Scoria；伟晶岩|Pegmatite；科马提岩|Komatiite',
    },
  ],
  [
    {
      id: 'museum-kant-categories', category: '哲学', prompt: '写出康德《纯粹理性批判》中的一个知性范畴。',
      helper: '指从量、质、关系和模态四组分出的十二个范畴。',
      reference: 'https://plato.stanford.edu/entries/categories/',
      terms: '单一性|统一性|单一|Unity；复多性|多样性|多数性|多|Plurality；全体性|总体性|全体|Totality；实在性|实在|Reality；否定性|否定|Negation；限制性|限制|Limitation；实体与偶性|实体和偶性|依存性与自存性|Inherence and subsistence；因果性|原因和结果|因果与依赖|Causality and dependence；相互作用|共同性|交互性|Community；可能性|可能与不可能|Possibility；存在性|存在与不存在|现实性|Existence；必然性|必然与偶然|Necessity',
    },
    {
      id: 'museum-ipa-places', category: '语言学', prompt: '写出国际音标表中一个肺部气流辅音的发音部位。',
      helper: '看辅音表的横轴分类。可写中文术语或英文。',
      reference: 'https://www.internationalphoneticassociation.org/content/chart',
      terms: '双唇|双唇音|Bilabial；唇齿|唇齿音|Labiodental；齿|齿音|Dental；齿龈|齿龈音|龈音|Alveolar；龈后|后齿龈|龈后音|Postalveolar；卷舌|卷舌音|Retroflex；硬腭|硬腭音|Palatal；软腭|软腭音|Velar；小舌|小舌音|Uvular；咽|咽音|Pharyngeal；声门|声门音|Glottal',
    },
    {
      id: 'museum-named-dwarf-planets', category: '天文学', prompt: '写一颗已经正式确认的太阳系矮行星。',
      helper: '接受五颗通行条目中的一个，中英文名都可以。',
      reference: 'https://science.nasa.gov/dwarf-planets/',
      terms: '冥王星|Pluto；谷神星|Ceres；阋神星|鬩神星|Eris；妊神星|Haumea；鸟神星|Makemake',
    },
    {
      id: 'museum-functional-rna', category: '分子生物学', prompt: '写一种按功能命名的 RNA。',
      helper: '可写常见缩写或完整名称，例如参与翻译或基因调控的种类。',
      reference: 'https://www.genome.gov/genetics-glossary/RNA',
      terms: '信使RNA|信使核糖核酸|mRNA；转运RNA|转移RNA|tRNA；核糖体RNA|rRNA；微小RNA|微RNA|miRNA；小干扰RNA|siRNA；长链非编码RNA|长非编码RNA|lncRNA；小核RNA|snRNA；小核仁RNA|snoRNA；环状RNA|circRNA；PIWI相互作用RNA|piRNA；反义RNA|asRNA；导向RNA|引导RNA|gRNA；信号识别颗粒RNA|SRP RNA；转移信使RNA|tmRNA；核糖开关RNA|核糖开关',
    },
    {
      id: 'museum-thirteen-classics', category: '中国经学', prompt: '写出《十三经》所收的一部经。',
      helper: '可写通行书名或公认简称。',
      reference: 'https://zh.wikisource.org/wiki/Portal:十三經',
      terms: '论语；孟子；诗经|毛诗；周易|易经；尚书|书经；礼记|小戴礼记；周礼|周官；仪礼；春秋左氏传|左传|左氏春秋；春秋公羊传|公羊传；春秋谷梁传|穀梁传|谷梁传；孝经；尔雅',
    },
    {
      id: 'museum-iraq-ancient-city', category: '古代史', prompt: '写一座遗址位于今天伊拉克境内的古代两河流域城市。',
      helper: '通常用古城译名或现代遗址的通行名称。',
      reference: 'https://www.metmuseum.org/essays/uruk-the-first-city',
      terms: '巴比伦|Babylon；乌尔|Ur；乌鲁克|Uruk；尼尼微|Nineveh；亚述城|阿舒尔|Assur|Ashur；尼普尔|Nippur；拉格什|Lagash；埃利都|Eridu；基什|Kish；伊辛|Isin；拉尔萨|Larsa；西帕尔|Sippar；舒鲁帕克|Shuruppak；库塔|库塔城|Kutha；埃什努纳|Eshnunna；卡尔胡|尼姆鲁德|Nimrud|Kalhu；杜尔沙鲁金|豪尔萨巴德|Khorsabad|Dur-Sharrukin',
    },
    {
      id: 'museum-isotope-dating', category: '考古科技', prompt: '写一种用于测定地质样品或古代遗存年龄的放射性同位素定年法。',
      helper: '可写同位素名称、常用缩写或完整的定年方法名。',
      reference: 'https://pubs.usgs.gov/gip/geotime/radiometric.html',
      terms: '碳十四定年|放射性碳定年|碳14|C-14|14C|Radiocarbon；铀铅定年|U-Pb|Uranium-lead；钾氩定年|K-Ar|Potassium-argon；氩氩定年|Ar-Ar|40Ar/39Ar；铷锶定年|Rb-Sr|Rubidium-strontium；钐钕定年|Sm-Nd|Samarium-neodymium；铀系定年|铀钍定年|U-Th|Uranium-series；铼锇定年|Re-Os|Rhenium-osmium；镥铪定年|Lu-Hf|Lutetium-hafnium；铀氦定年|铀钍氦定年|U-Th-He；铅铅定年|Pb-Pb|Lead-lead',
    },
  ],
  [
    {
      id: 'museum-plato-dialogue', category: '哲学史', prompt: '写一部通常归于柏拉图的对话录。',
      helper: '中文通译、原书或常见英文名均可。',
      reference: 'https://plato.stanford.edu/entries/plato/',
      terms: '理想国|国家篇|共和国|Republic；会饮篇|会饮|飨宴篇|Symposium；斐多篇|斐多|Phaedo；斐德若篇|斐德罗篇|斐德若|Phaedrus；美诺篇|米诺篇|美诺|Meno；泰阿泰德篇|泰阿泰德|Theaetetus；蒂迈欧篇|蒂迈乌斯篇|Timaeus；法律篇|法篇|Laws；智者篇|诡辩者篇|Sophist；政治家篇|Statesman；巴门尼德篇|帕门尼德篇|Parmenides；克里同篇|克里托篇|Crito；高尔吉亚篇|戈尔吉亚篇|Gorgias；普罗泰戈拉篇|Protagoras；欧绪弗洛篇|欧提弗罗篇|Euthyphro；吕西斯篇|利西斯篇|Lysis；菲勒布篇|Philebus；克拉底鲁篇|Cratylus；克里提阿斯篇|Critias',
    },
    {
      id: 'museum-diatonic-mode', category: '音乐理论', prompt: '写出现代西方乐理常见七种自然调式中的一种。',
      helper: '可写对应的中文名称或英文名称。',
      reference: 'https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/',
      terms: '伊奥尼亚调式|伊奥尼亚|Ionian|自然大调；多利亚调式|多利亚|多里安|Dorian；弗里几亚调式|弗里吉亚调式|弗里几亚|Phrygian；利底亚调式|利迪亚调式|利底亚|Lydian；混合利底亚调式|混合利迪亚|米克索利底亚|Mixolydian；爱奥利亚调式|艾奥利亚调式|爱奥利亚|Aeolian|自然小调；洛克里亚调式|洛克里亚|洛克利亚|Locrian',
    },
    {
      id: 'museum-membrane-organelle', category: '细胞生物学', prompt: '写一种具有生物膜包围的真核细胞细胞器。',
      helper: '植物、动物或其他真核细胞中常见的都算。',
      reference: 'https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells',
      terms: '细胞核|胞核|Nucleus；线粒体|Mitochondrion|Mitochondria；叶绿体|Chloroplast；内质网|粗面内质网|滑面内质网|光面内质网|Endoplasmic reticulum|ER；高尔基体|高尔基复合体|Golgi apparatus；溶酶体|Lysosome；液泡|Vacuole；过氧化物酶体|Peroxisome；内体|Endosome；质体|Plastid；自噬体|Autophagosome；运输小泡|囊泡|Vesicle；乙醛酸循环体|Glyoxysome',
    },
    {
      id: 'museum-roman-five-emperors', category: '古典史', prompt: '写一位通常被列入罗马「五贤帝」的皇帝。',
      helper: '可用姓名的常见中英文译法。',
      reference: 'https://www.britannica.com/topic/Five-Good-Emperors',
      terms: '涅尔瓦|涅韦尔瓦|Nerva；图拉真|图拉扬|Trajan；哈德良|哈德里安|Hadrian；安敦尼·毕尤|安敦宁·毕尤|安东尼·庇护|安东尼努斯·皮乌斯|安托尼努斯·皮乌斯|Antoninus Pius；马可·奥勒留|马尔库斯·奥列里乌斯|马可奥勒略|Marcus Aurelius',
    },
    {
      id: 'museum-fourth-period-d', category: '化学', prompt: '写一种第四周期、第 3 至第 12 族的元素。',
      helper: '可写中文名、英文名或符号。元素符号按大小写。',
      reference: 'https://iupac.org/what-we-do/periodic-table-of-elements/',
      terms: '铁|Fe|Iron；铜|Cu|Copper；锌|Zn|Zinc；钛|Ti|Titanium；锰|Mn|Manganese；镍|Ni|Nickel；铬|Cr|Chromium；钴|Co|Cobalt；钒|V|Vanadium；钪|Sc|Scandium',
    },
    {
      id: 'museum-fifteen-airs', category: '中国文献', prompt: '写出《诗经》十五国风中的一个分组名。',
      helper: '例如写某一种「风」的分类名，单篇诗题另算。',
      reference: 'https://ctext.org/wiki.pl?chapter=521274&if=en&remap=gb',
      terms: '周南；召南；邶风|邶；鄘风|鄘；卫风|卫；王风|王；郑风|郑；齐风|齐；魏风|魏；唐风|唐；秦风|秦；陈风|陈；桧风|桧|郐风|郐；曹风|曹；豳风|豳',
    },
    {
      id: 'museum-crystal-system', category: '矿物学', prompt: '写出晶体学七大晶系中的一种。',
      helper: '采用国际晶体学联合会常用分类，可写中文或英文术语。',
      reference: 'https://dictionary.iucr.org/Crystal_system',
      terms: '立方晶系|等轴晶系|Cubic；四方晶系|正方晶系|Tetragonal；六方晶系|Hexagonal；三方晶系|Trigonal；正交晶系|斜方晶系|Orthorhombic；单斜晶系|Monoclinic；三斜晶系|Triclinic',
    },
  ],
]);
