import type { Question } from './questions.ts';

type Draft = {
  id: string;
  category: string;
  prompt: string;
  helper: string;
  terms: string;
  reference?: string;
};

// Each entry is a canonical display label, optionally followed by accepted aliases.
export function expansionQuestion({ id, category, prompt, helper, terms, reference }: Draft): Omit<Question, 'index'> {
  const estimates = [23, 20, 18, 16, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3];
  const answers = terms.split('；').map((entry, index) => {
    const [label, ...aliases] = entry.split('|');
    return { label, aliases, pct: estimates[Math.min(index, estimates.length - 1)] };
  });
  return {
    id, category, categoryEn: reference ? 'MUSEUM' : 'DAILY',
    prompt, helper, reference, placeholder: '写下一个名称',
    timeLimit: 28, answers, invalidNotes: [],
  };
}

export function indexExpansionPacks(drafts: readonly (readonly Draft[])[]): readonly (readonly Question[])[] {
  return drafts.map(pack => pack.map((draft, index) => ({ ...expansionQuestion(draft), index: index + 1 })));
}

export const CLASSIC_EXPANSION = indexExpansionPacks([
  [
    {
      id: 'citrus-fruit', category: '食物观察', prompt: '说出一种柑橘类水果。',
      helper: '常见品种和通行商品名都可以。',
      terms: '橘子|橘|桔子|柑橘；橙子|橙|甜橙；柠檬|黄柠檬；柚子|柚|文旦；葡萄柚|西柚；金橘|金桔|金柑；青柠|莱姆|青柠檬；脐橙|赣南脐橙；血橙；丑橘|丑柑|不知火；砂糖橘|沙糖桔|沙糖橘；蜜橘|蜜桔|温州蜜柑；佛手柑|佛手；香橼|枸橼；沃柑；耙耙柑|春见；贡柑|皇帝柑；椪柑；酸橙|苦橙；茂谷柑；红美人柑橘|红美人',
    },
    {
      id: 'soft-body-animal', category: '动物世界', prompt: '说出一种属于软体动物门的动物。',
      helper: '海里、河里或陆地上的都可以。',
      terms: '蜗牛|陆螺；章鱼|八爪鱼；乌贼|墨鱼；鱿鱼|枪乌贼；蛤蜊|花蛤|蛤；牡蛎|生蚝|蚝；贻贝|淡菜|青口贝；扇贝|海扇；鲍鱼|鲍；河蚌|蚌；田螺；蛞蝓|鼻涕虫；福寿螺|苹果螺；海兔；海蛞蝓；石鳖；鹦鹉螺；竹蛏|蛏子；海螺；珍珠贝；象拔蚌；九孔鲍；砗磲',
    },
    {
      id: 'plucked-instrument', category: '声音实验', prompt: '说出一种主要靠拨动琴弦发声的乐器。',
      helper: '弹拨乐器。琴弓拉响的乐器另算。',
      terms: '吉他|结他|guitar；古筝|筝；琵琶；古琴|七弦琴；竖琴|harp；尤克里里|乌克丽丽|ukulele；三弦；柳琴；月琴；阮|中阮|大阮；冬不拉|东不拉；曼陀林|曼陀铃；班卓琴|班卓|banjo；巴拉莱卡|三角琴；西塔尔琴|西塔琴|sitar；瑟；箜篌；乌德琴|oud；鲁特琴|lute；羽管键琴|拨弦古钢琴；三味线|夏米森；卡农琴|qanun；里拉琴|里拉|lyre；日本筝|筝琴',
    },
    {
      id: 'measuring-tool', category: '日常物品', prompt: '写出一种用来测量长度的工具。',
      helper: '可以量长宽、高度或直径。',
      terms: '卷尺|皮尺|钢卷尺；直尺|尺子|刻度尺；游标卡尺|卡尺|数显卡尺；米尺；千分尺|螺旋测微器；激光测距仪|激光尺；测距轮|滚轮测距仪；量身尺|裁缝尺；木工折尺|折叠尺；内径表；测高尺|身高尺；深度尺；三角尺|三角板；塞尺|厚薄规；分规；外径千分尺；深度千分尺；超声波测距仪',
    },
    {
      id: 'europe-capital', category: '地图记忆', prompt: '写一个位于欧洲的国家首都。',
      helper: '写城市名，可用通行中文译名或英文名。',
      reference: 'https://www.un.org/geospatial/content/europe',
      terms: '伦敦|London；巴黎|Paris；柏林|Berlin；罗马|Rome；马德里|Madrid；雅典|Athens；维也纳|Vienna；布鲁塞尔|Brussels；阿姆斯特丹|Amsterdam；里斯本|Lisbon；布拉格|Prague；华沙|Warsaw；哥本哈根|Copenhagen；都柏林|Dublin；奥斯陆|Oslo；斯德哥尔摩|Stockholm；赫尔辛基|Helsinki；雷克雅未克|Reykjavik；伯尔尼|Bern；布达佩斯|Budapest；布加勒斯特|Bucharest；索非亚|索菲亚|Sofia；基辅|基伊夫|Kyiv；莫斯科|Moscow；明斯克|Minsk；塔林|Tallinn；里加|Riga；维尔纽斯|Vilnius；卢森堡市|卢森堡|Luxembourg；布拉迪斯拉发|Bratislava；卢布尔雅那|Ljubljana；萨格勒布|Zagreb；萨拉热窝|Sarajevo；贝尔格莱德|Belgrade；斯科普里|Skopje；波德戈里察|Podgorica；地拉那|Tirana；基希讷乌|Chișinău|Chisinau；瓦莱塔|Valletta；圣马力诺市|圣马力诺|San Marino；梵蒂冈城|梵蒂冈|Vatican City；安道尔城|Andorra la Vella；瓦杜兹|Vaduz；摩纳哥|Monaco',
    },
    {
      id: 'compound-surname', category: '文字游戏', prompt: '说出一个常见的中文复姓。',
      helper: '写由两个汉字构成的姓氏。',
      terms: '欧阳；司马；上官；诸葛；东方；慕容；令狐；皇甫；尉迟；公孙；长孙；司徒；司空；闻人；宇文；夏侯；鲜于；端木；南宫；西门；东郭；百里；独孤；钟离；申屠；轩辕；呼延；澹台；第五；万俟；左丘；叱干；公羊',
    },
    {
      id: 'bicycle-part', category: '日常物品', prompt: '说出自行车上的一个部件。',
      helper: '山地车、公路车和通勤车的零件都可以。',
      terms: '车架；车把|手把；座垫|车座|鞍座；脚踏板|脚蹬|踏板；链条|车链；轮胎|车胎|外胎；车轮|轮子；刹车|车闸|制动器；辐条|钢丝辐条；飞轮；链轮|牙盘；花鼓；前叉；内胎；变速器|变速拨链器；车铃|铃铛；挡泥板；车撑|脚撑；车圈|轮圈；立管|座管；把立；曲柄；中轴；快拆杆；货架|后货架；刹把|刹车手柄；刹车线；气门嘴；车筐|车篮；反光片；前灯|车灯',
    },
  ],
  [
    {
      id: 'soy-food', category: '食物观察', prompt: '写一种以大豆为主要原料的食品或调味料。',
      helper: '黄豆和黑大豆做的都可以。',
      terms: '豆腐|水豆腐；豆浆|豆奶；豆皮|豆腐皮|油皮；腐竹；豆干|豆腐干|香干；豆芽|黄豆芽；纳豆；酱油|生抽|老抽；豆豉；豆腐乳|腐乳|南乳；黄豆豆瓣酱；黄豆酱|大豆酱；味噌|味增；天贝|tempeh；素鸡；油豆腐|豆泡|豆腐泡；豆花|豆腐脑；臭豆腐；豆筋；豆渣；豆粉|黄豆粉|熟豆粉；豆腐丝|千张丝；豆腐卷；大豆蛋白肉|大豆组织蛋白|大豆素肉；豆饼；大豆油|豆油',
    },
    {
      id: 'common-migratory-bird', category: '动物世界', prompt: '写一种常见的候鸟。',
      helper: '至少一部分种群会规律地季节迁徙。',
      terms: '家燕|燕子；大雁|雁；白鹳|东方白鹳|西方白鹳；丹顶鹤；天鹅|大天鹅|小天鹅；灰鹤；红嘴鸥；斑头雁；鸿雁；白头鹤；白枕鹤；黄鹂；普通杜鹃|布谷鸟；夜莺；雨燕|北京雨燕；白鹭|小白鹭；鹬|滨鹬；反嘴鹬；红脚鹬；鸳鸯；绿头鸭；针尾鸭；海鸥；鹗|鱼鹰；燕鸥|普通燕鸥；鸻|环颈鸻；黑脸琵鹭；勺嘴鹬；白鹤；灰头麦鸡',
    },
    {
      id: 'keyboard-instrument', category: '声音实验', prompt: '说出一种有一排琴键的乐器。',
      helper: '需要演奏者按琴键来演奏。',
      terms: '钢琴|三角钢琴|立式钢琴；电子琴|电子键盘；手风琴|键盘手风琴；管风琴；羽管键琴|拨弦古钢琴；电钢琴|数码钢琴；口风琴|键盘口琴；簧风琴|脚踏风琴；合成器|键盘合成器；钢片琴|赛莱斯塔；古钢琴|击弦古钢琴|clavichord；电风琴；键盘式钟琴；乐器数字接口键盘|MIDI键盘；排钟|carillon',
    },
    {
      id: 'kitchen-strainer', category: '厨房清单', prompt: '说出一种厨房里用来过滤或沥水的工具。',
      helper: '洗菜、捞面、泡茶、研磨咖啡时用到的都算。',
      terms: '漏勺|笊篱|捞勺；沥水篮|洗菜篮|滤水篮；筛子|滤网|滤筛；漏盆|滤盆；茶漏|茶滤|泡茶球；咖啡滤纸|咖啡滤杯；纱布|过滤布；豆浆过滤袋|豆浆滤网；面粉筛|粉筛；滤油网|油滤勺；漏斗|带滤网漏斗；榨汁过滤网；奶酪布；挂耳滤袋；调酒滤冰器；面条笊篱；布滤袋；沥水架',
    },
    {
      id: 'south-america-country', category: '地图记忆', prompt: '写一个位于南美洲的独立国家。',
      helper: '写国名，海外领地除外。',
      reference: 'https://unstats.un.org/unsd/methodology/m49/',
      terms: '巴西|Brazil；阿根廷|Argentina；智利|Chile；秘鲁|Peru；哥伦比亚|Colombia；委内瑞拉|Venezuela；乌拉圭|Uruguay；巴拉圭|Paraguay；厄瓜多尔|Ecuador；玻利维亚|Bolivia；圭亚那|Guyana；苏里南|Suriname',
    },
    {
      id: 'file-extension', category: '电脑日常', prompt: '写一个常见文件格式的扩展名。',
      helper: '可以写 docx 这样的后缀，开头的点可以省略。',
      terms: 'txt|.txt；pdf|.pdf；docx|.docx；jpg|.jpg|jpeg|.jpeg；png|.png；mp4|.mp4；mp3|.mp3；zip|.zip；xlsx|.xlsx；pptx|.pptx；gif|.gif；csv|.csv；html|.html|htm|.htm；json|.json；md|.md；webp|.webp；svg|.svg；wav|.wav；flac|.flac；avi|.avi；mkv|.mkv；mov|.mov；rar|.rar；7z|.7z；gz|.gz；tar|.tar；tiff|.tiff|tif|.tif；bmp|.bmp；heic|.heic；xml|.xml；yaml|.yaml|yml|.yml；tsv|.tsv；doc|.doc；xls|.xls；ppt|.ppt；sqlite|.sqlite；epub|.epub；webm|.webm；avif|.avif；odt|.odt',
    },
    {
      id: 'pasta-shape', category: '口味地图', prompt: '写一种常见的意式面食形状。',
      helper: '可用意大利语名称或常见中文叫法，酱汁名除外。',
      terms: '细长意面|细长面|spaghetti；笔管面|斜管面|penne；螺旋面|fusilli；蝴蝶面|蝴蝶结面|farfalle；千层面|lasagne|lasagna；宽扁面|fettuccine；意式宽面|tagliatelle；贝壳面|conchiglie；意式通心粉|通心粉|maccheroni|macaroni；粗管面|rigatoni；天使发丝面|capellini；扁圆面|linguine；意大利饺子|ravioli；意式小馄饨|tortellini；猫耳朵面|猫耳面|orecchiette；米粒面|orzo|risoni；意式宽带面|pappardelle；空心长面|bucatini；意式大管面|cannelloni',
    },
  ],
  [
    {
      id: 'true-tea', category: '口味地图', prompt: '说一种用茶树的叶子制成的茶。',
      helper: '写茶类或具体茶品。花草茶和奶茶另算。',
      terms: '绿茶；红茶；乌龙茶|青茶；白茶；黑茶；黄茶；普洱茶|生普|熟普|生普洱|熟普洱；铁观音；龙井茶|龙井|西湖龙井；碧螺春；大红袍；毛尖|信阳毛尖|都匀毛尖；茉莉花茶|茉莉香片；白毫银针；白牡丹；寿眉；祁门红茶|祁红；滇红；金骏眉；正山小种；冻顶乌龙；东方美人；凤凰单丛；君山银针；六安瓜片；太平猴魁；六堡茶；安化黑茶；茯砖茶；蒙顶黄芽；武夷肉桂；武夷水仙；阿萨姆红茶|阿萨姆；大吉岭红茶|大吉岭；锡兰红茶；抹茶；煎茶；玉露；日本焙茶|焙茶',
    },
    {
      id: 'freshwater-fish', category: '动物世界', prompt: '写一种常生活在淡水里的鱼。',
      helper: '河、湖或淡水鱼缸里常见的都可以。',
      terms: '鲤鱼|鲤；鲫鱼|鲫；草鱼|鲩鱼；鲢鱼|白鲢|鲢；鳙鱼|胖头鱼|花鲢；青鱼；罗非鱼；鲶鱼|鲇鱼；黑鱼|乌鳢|乌鱼；鳜鱼|桂鱼|鳌花鱼；鳊鱼|团头鲂|武昌鱼；黄鳝|鳝鱼；泥鳅；鲈鱼|大口黑鲈|加州鲈；金鱼；孔雀鱼；斑马鱼；锦鲤；斗鱼|中国斗鱼|暹罗斗鱼；七彩神仙鱼；麦穗鱼；虹鳟；狗鱼；翘嘴鲌；刀鳅；鲮鱼；鲟鱼；雀鳝；银龙鱼；电鳗；河鲈；食人鲳|水虎鱼',
    },
    {
      id: 'camera-parts', category: '日常物品', prompt: '写出数码相机的一个部件。',
      helper: '机身、可换镜头和常见附属件都可以。',
      terms: '镜头|摄影镜头；传感器|感光元件|感光传感器|CMOS；快门|机械快门；光圈|光阑；取景器|电子取景器|EVF；显示屏|液晶屏|屏幕|LCD；电池|相机电池；记忆卡|存储卡|SD卡；镜头盖；遮光罩；闪光灯；热靴；机身；快门按钮|快门键；变焦环；对焦环；反光镜；五棱镜；三脚架接口；卡口|镜头卡口；模式拨盘；肩屏；取景目镜；相机背带；滤镜；电池仓；防抖组件；光学低通滤镜',
    },
    {
      id: 'natural-fabric-fibre', category: '衣料观察', prompt: '写一种可用于纺织的天然纤维。',
      helper: '植物纤维和动物纤维都可以。',
      terms: '棉纤维|棉花|棉；羊毛；蚕丝|丝|桑蚕丝；亚麻；大麻纤维|汉麻|大麻；苎麻；黄麻；羊绒|开司米；驼绒|骆驼绒|骆驼毛；兔毛|安哥拉兔毛；牦牛毛|牦牛绒；羊驼毛|羊驼绒；马海毛|安哥拉山羊毛；木棉纤维|木棉；柞蚕丝|野蚕丝；蕉麻|马尼拉麻；剑麻；菠萝叶纤维|菠萝麻；椰壳纤维；葛纤维|葛麻；马毛',
    },
    {
      id: 'yangtze-main-city', category: '中国地图', prompt: '写一座被长江干流流经或沿边经过的城市。',
      helper: '写市名，干流沿岸都算。',
      terms: '重庆；武汉；南京；上海；苏州；镇江；扬州；南通；泰州；常州；无锡；芜湖；安庆；铜陵；马鞍山；池州；九江；黄石；鄂州；黄冈；咸宁；荆州；宜昌；岳阳；泸州；宜宾；江阴；张家港；太仓；靖江；仪征',
    },
    {
      id: 'one-idiom', category: '文字游戏', prompt: '说一个包含「一」的四字成语。',
      helper: '「一」在哪个位置都可以。',
      terms: '一心一意；一帆风顺；一马当先；一见钟情；一鸣惊人；一举两得；一石二鸟；一目了然；一知半解；一网打尽；一针见血；一本正经；一丝不苟；举一反三；百里挑一；独一无二；焕然一新；千钧一发；略胜一筹；首屈一指；一望无际；一成不变；一筹莫展；一塌糊涂；一鼓作气；一蹴而就；一败涂地；一诺千金；一贫如洗；一意孤行；一劳永逸；一波三折；一笑置之；一相情愿；一无所知；孤注一掷；如出一辙；融为一体；大吃一惊；沧海一粟；背水一战；不堪一击；可见一斑',
    },
    {
      id: 'cold-dessert', category: '口味地图', prompt: '写一种通常会冰镇或冷冻后吃的甜品。',
      helper: '中式、西式或其他地方甜品都可以。',
      terms: '冰淇淋|雪糕|意式冰淇淋|gelato；刨冰|绵绵冰；冰棍|冰棒|棒冰；冰粉；双皮奶；芒果布丁|布丁；果冻；奶冻|意式奶冻|panna cotta；酸奶冰淇淋|冻酸奶；慕斯|慕斯蛋糕；提拉米苏|tiramisu；生乳酪蛋糕|免烤芝士蛋糕|冷藏芝士蛋糕；雪媚娘；杨枝甘露；龟苓膏；冰豆花；仙草冻|烧仙草冻；凉粉|白凉粉|黑凉粉；冰粥；椰子冻|椰冻；冰镇绿豆沙；水果捞；雪葩|冰沙|sorbet；雪花冰；冰镇西米露；摩摩喳喳；奶酪冰淇淋',
    },
  ],
]);
