import { CLASSIC_EXPANSION } from './expandedPacks.ts';
import { ACCESSIBLE_MUSEUM_PACKS } from './accessibleMuseum.ts';
import { MUSEUM_EXPANSION } from './expandedMuseum.ts';
import { MUSEUM_PACKS } from './museumPacks.ts';
import { ROTATING_PACKS } from './rotatingPacks.ts';

export interface AnswerEntry {
  label: string;
  pct: number;
  aliases?: string[];
  entityId?: string;
}

export interface InvalidNote {
  match: string[];
  note: string;
}

export interface Question {
  id: string;
  index: number;
  category: string;
  categoryEn: string;
  prompt: string;
  helper: string;
  placeholder: string;
  timeLimit: number;
  answers: AnswerEntry[];
  invalidNotes: InvalidNote[];
  ambiguousForms?: Array<{ form: string; labels: string[] }>;
  reference?: string;
}

const a = (label: string, pct: number, aliases: string[] = []): AnswerEntry => ({
  label,
  pct,
  aliases,
});

/**
 * 首发七题。旧版的存档和补传继续使用这一套。
 * pct 是答案稀有度的预设估算。
 */
const ORIGINAL_PACK: readonly Question[] = [
  {
    id: 'purple-food',
    index: 1,
    category: '食物观察',
    categoryEn: 'FOOD WATCH',
    prompt: '说出一种天然呈紫色的食物。',
    helper: '水果、蔬菜、主食都算。',
    placeholder: '一个吃的……',
    timeLimit: 28,
    answers: [
      a('茄子', 23.5, ['紫茄子']),
      a('葡萄', 20.4, ['紫葡萄', '巨峰葡萄']),
      a('紫薯', 17.6, ['紫地瓜', '紫番薯', '紫甘薯']),
      a('蓝莓', 14.2),
      a('紫甘蓝', 10.8, ['紫包菜', '紫卷心菜', '紫椰菜', '紫叶甘蓝']),
      a('桑葚', 8.1, ['桑椹', '桑果', '桑葚子']),
      a('紫菜', 7.2),
      a('西梅', 7.0, ['紫李子']),
      a('黑米', 6.3, ['紫黑米']),
      a('紫洋葱', 6.0, ['洋葱', '紫皮洋葱', '洋葱头']),
      a('紫米', 5.4, ['紫糯米', '紫江米']),
      a('紫苏', 3.4, ['紫苏叶']),
      a('黑提', 3.0, ['黑葡萄']),
      a('黑莓', 2.8, ['黑莓果']),
      a('紫玉米', 2.4, ['紫糯玉米', '黑糯玉米']),
      a('黑布林', 2.2, ['黑李子', '紫布林']),
      a('紫苋菜', 1.9, ['红苋菜', '紫苋', '紫汗菜']),
      a('红心火龙果', 1.9, ['紫心火龙果', '红肉火龙果']),
      a('紫叶生菜', 1.5, ['紫生菜', '紫叶莴苣']),
      a('紫萝卜', 1.5, ['紫心萝卜', '紫皮萝卜']),
      a('紫土豆', 1.4, ['紫色土豆', '紫洋芋', '紫色马铃薯', '紫马铃薯']),
      a('黑加仑', 1.3, ['黑醋栗', '黑加仑子']),
      a('紫山药', 1.3, ['紫淮山']),
      a('紫芋头', 1.2, ['紫芋', '紫毛芋']),
      a('紫胡萝卜', 1.1, ['紫色胡萝卜']),
      a('紫花菜', 1.0, ['紫花椰菜', '紫色花椰菜', '紫色菜花', '紫菜花']),
      a('紫无花果', 0.9, ['紫皮无花果']),
      a('紫番茄', 0.8, ['紫西红柿', '紫色番茄', '紫色西红柿']),
      a('黑枸杞', 0.8, ['黑果枸杞']),
      a('紫扁豆', 0.6, ['紫豆角', '紫芸豆', '紫四季豆']),
      a('紫菜苔', 0.5, ['红菜苔', '紫菜薹', '红菜薹']),
      a('紫菊苣', 0.4),
      a('紫叶李', 0.35, ['紫叶李果', '红叶李']),
      a('紫背菜', 0.35, ['红凤菜', '紫背天葵', '紫背菜叶', '紫贝菜']),
      a('紫辣椒', 0.35, ['紫色辣椒']),
      a('紫芦笋', 0.3, ['紫色芦笋']),
      a('紫秋葵', 0.25, ['紫色秋葵']),
      a('紫羽衣甘蓝', 0.25, ['紫色羽衣甘蓝']),
      a('紫莴笋', 0.2, ['紫莴苣']),
      a('紫贝贝南瓜', 0.2, ['紫皮贝贝南瓜', '紫南瓜']),
      a('紫花豆', 0.18, ['紫色花豆']),
      a('蓝靛果', 0.15, ['蓝靛果忍冬']),
      a('黑豆', 0.7, ['黑大豆', '乌豆']),
      a('紫架豆', 0.4, ['紫架豆角', '紫架豆王']),
      a('紫白菜', 0.6, ['紫色大白菜', '紫大白菜']),
    ],
    invalidNotes: [
      { match: ['香蕉'], note: '香蕉黄得很坦率，和紫色不沾边。' },
      { match: ['火龙果'], note: '白心火龙果不服。得说清楚，是红心的那种。' },
      { match: ['番茄', '西红柿'], note: '普通番茄是红的。紫番茄确实有，但得把「紫」带上。' },
      { match: ['山竹'], note: '山竹的壳是紫的，可吃的是白白的果肉——这次先不算。' },
    ],
  },
  {
    id: 'color-animal',
    index: 2,
    category: '文字游戏',
    categoryEn: 'WORD PLAY',
    prompt: '说出一种名字里带颜色的动物。',
    helper: '名字里得真有那个颜色字。',
    placeholder: '一种动物……',
    timeLimit: 28,
    answers: [
      a('白兔', 15.2, ['小白兔', '白兔子']),
      a('青蛙', 14.0),
      a('黑猫', 12.0, ['黑猫咪', '黑猫猫']),
      a('金鱼', 11.0),
      a('灰兔', 9.0, ['灰兔子']),
      a('白鸽', 9.0, ['白鸽子']),
      a('黑熊', 8.0, ['黑瞎子']),
      a('蓝鲸', 8.0),
      a('白鹭', 7.0, ['小白鹭', '大白鹭']),
      a('黄牛', 16.0),
      a('白天鹅', 6.5),
      a('白鲸', 5.2),
      a('灰狼', 5.0, ['灰狼']),
      a('金毛', 5.0, ['金毛犬', '金毛寻回犬', '金毛狗']),
      a('黄鹂', 4.8, ['黄莺', '黄鹂鸟']),
      a('白虎', 4.6, ['白老虎']),
      a('金丝猴', 4.6),
      a('绿头鸭', 4.5),
      a('棕熊', 4.5, ['棕熊']),
      a('乌鸦', 4.4),
      a('黄鼠狼', 4.2),
      a('黑天鹅', 4.2),
      a('灰熊', 4.2),
      a('黑猩猩', 4.0),
      a('黄蜂', 3.4),
      a('丹顶鹤', 3.0),
      a('黑豹', 3.0),
      a('黑鱼', 2.8),
      a('黄鱼', 2.6, ['大黄鱼', '黄花鱼']),
      a('乌鸡', 2.6, ['乌骨鸡']),
      a('金枪鱼', 2.6),
      a('金丝雀', 2.4),
      a('青蛇', 2.2, ['竹叶青']),
      a('白鼠', 2.2, ['小白鼠', '白老鼠']),
      a('灰喜鹊', 2.2),
      a('黄雀', 2.2),
      a('金龙鱼', 2.2),
      a('红蜻蜓', 2.0),
      a('蓝孔雀', 2.0),
      a('金钱豹', 2.0),
      a('黄鳝', 2.0),
      a('黑马', 2.0),
      a('红鲤鱼', 1.8, ['红鲤']),
      a('金丝熊', 1.8),
      a('白蛇', 1.8),
      a('金龟子', 1.5),
      a('红毛猩猩', 1.4, ['红猩猩']),
      a('白孔雀', 1.4),
      a('绿海龟', 1.4),
      a('黑狗', 1.4),
      a('黑寡妇', 1.3, ['黑寡妇蜘蛛']),
      a('绿孔雀', 1.2),
      a('红狐', 1.6, ['红狐狸']),
      a('红蚂蚁', 1.2, ['红火蚁']),
      a('红蜘蛛', 1.1),
      a('银狐', 1.1),
      a('青鱼', 1.1),
      a('黄金蟒', 1.2),
      a('金渐层', 1.2),
      a('青蟹', 1.0),
      a('白犀牛', 1.0, ['白犀']),
      a('绿鬣蜥', 0.9, ['绿鬣蜥蜴']),
      a('蓝鲨', 0.9),
      a('白狐', 1.2),
      a('灰松鼠', 0.9),
      a('绿鹦鹉', 1.0, ['绿色鹦鹉']),
      a('黑鸭', 0.9),
      a('银渐层', 0.9),
      a('青虾', 0.8),
      a('红嘴鸥', 0.8),
      a('绿树蟒', 0.5),
      a('绿毛龟', 0.6),
      a('黑犀牛', 0.5, ['黑犀']),
      a('紫貂', 0.7),
      a('灰鲸', 0.7),
      a('赤狐', 0.7),
      a('黑曼巴', 0.7),
      a('绿蛙', 0.7),
      a('金雕', 0.6),
      a('青鸟', 0.6),
      a('白貂', 0.5),
      a('黑颈鹤', 0.5),
      a('红鹳', 0.3),
      a('红腹锦鸡', 0.45),
      a('蓝环章鱼', 0.4),
      a('金环蛇', 0.4, ['金环蛇']),
      a('红嘴蓝鹊', 0.4),
      a('赤兔', 0.4, ['赤兔马']),
      a('白鳍豚', 0.7, ['白鱀豚']),
      a('黑叶猴', 0.15),
      a('黑脉金斑蝶', 0.05),
      a('黑脚企鹅', 0.08),
      a('白鹇', 0.25),
      a('白鲟', 0.25),
      a('白唇鹿', 0.15),
      a('蓝箭毒蛙', 0.15, ['蓝色箭毒蛙', '蓝毒箭蛙']),
      a('蓝闪蝶', 0.12, ['大蓝闪蝶']),
      a('蓝凤冠鸠', 0.06),
      a('紫蛙', 0.15),
      a('紫水鸡', 0.15, ['紫色水鸡']),
      a('紫啸鸫', 0.08),
      a('粉红海豚', 0.3, ['粉色海豚', '粉红海豚']),
      a('粉红琵鹭', 0.08),
      a('褐马鸡', 0.2),
      a('褐家鼠', 0.15),
      a('灰林鸮', 0.2),
      a('棕鬣狗', 0.2, ['棕鬣狗']),
      a('红珊瑚', 0.3),
      a('黄喉貂', 0.3),
      a('黄颡鱼', 0.3, ['黄辣丁', '黄骨鱼']),
      a('黄脚三趾鹑', 0.05),
      a('蓝企鹅', 0.2, ['小蓝企鹅']),
      a('白腹锦鸡', 0.1),
      a('绿瘦蛇', 0.08),
      a('赤链蛇', 0.2, ['赤链蛇']),
      a('赤麻鸭', 0.15),
      a('朱鹮', 0.6, ['朱鹭']),
      a('朱雀', 0.9),
      a('蓝鹊', 0.3),
      a('黑卷尾', 0.08),
      a('黑鹳', 0.08),
      a('黑颈天鹅', 0.1),
      a('黑琴鸡', 0.05),
      a('青头潜鸭', 0.08),
      a('银鸥', 0.3),
      a('银鱼', 0.9),
      a('银龙鱼', 0.5),
      a('银环蛇', 0.8),
      a('赤腹鹰', 0.08),
      a('灰孔雀雉', 0.08),
      a('蓝头金刚鹦鹉', 0.08, ['蓝黄金刚鹦鹉']),
      a('蓝毒蛙', 0.1, ['蓝色毒箭蛙']),
      a('绿尾虹雉', 0.06),
      a('白眉长臂猿', 0.08),
      a('红腿白臀叶猴', 0.03, ['红腿叶猴']),
      a('乌贼', 1.8),
      a('乌鱼', 1.1, ['乌鳢']),
      a('翠鸟', 2.0),
      a('紫燕', 0.1),
      a('蓝脚鲣鸟', 0.4, ['蓝足鲣鸟']),
      a('红脚鲣鸟', 0.2),
      a('黑脚信天翁', 0.2),
      a('橘猫', 1.4, ['橙猫']),
    ],
    invalidNotes: [
      { match: ['熊猫'], note: '大熊猫名字里没有颜色字。黑白是它的配色，不是它的名字。' },
      { match: ['斑马'], note: '斑马的「斑」是花纹，不是颜色字。' },
      { match: ['变色龙'], note: '变色龙会变颜色，但名字里没有颜色字。' },
      { match: ['梅花鹿'], note: '梅花鹿的名字里是「梅花」，不是颜色。' },
      { match: ['企鹅'], note: '企鹅名字里没有颜色字，黑白只是它的穿搭。' },
      { match: ['长颈鹿'], note: '长颈鹿：名字里没有颜色，脖子倒是有长度。' },
    ],
  },
  {
    id: 'glass-object',
    index: 3,
    category: '生活常识',
    categoryEn: 'DAILY OBJECTS',
    prompt: '说出一种通常用玻璃制作的物品。',
    helper: '家里的、实验室的、街上的都行。',
    placeholder: '一件物品……',
    timeLimit: 28,
    answers: [
      a('杯子', 30.5, ['水杯', '玻璃杯', '玻璃水杯', '玻璃杯子', '杯']),
      a('瓶子', 24.0, ['玻璃瓶', '玻璃瓶子', '瓶']),
      a('镜子', 22.0, ['玻璃镜', '镜']),
      a('窗户', 19.0, ['窗', '玻璃窗', '窗玻璃']),
      a('灯泡', 15.0, ['白炽灯', '白炽灯泡', '玻璃灯泡', '电灯泡']),
      a('鱼缸', 12.0, ['玻璃鱼缸', '水族箱', '玻璃水族箱']),
      a('花瓶', 10.5, ['玻璃花瓶']),
      a('酒杯', 9.0, ['高脚杯', '玻璃酒杯', '红酒杯', '香槟杯', '玻璃高脚杯']),
      a('眼镜', 8.5, ['眼镜片', '镜片', '近视镜', '近视眼镜', '老花镜', '花镜']),
      a('温度计', 8.0, ['体温计', '水银温度计', '玻璃温度计']),
      a('啤酒瓶', 7.0, ['酒瓶', '玻璃酒瓶']),
      a('试管', 6.0, ['玻璃试管']),
      a('车窗', 5.5, ['汽车玻璃', '汽车车窗', '车窗玻璃']),
      a('玻璃门', 5.0, ['门玻璃', '玻璃门扇']),
      a('药瓶', 5.0, ['玻璃药瓶']),
      a('香水瓶', 5.0, ['玻璃香水瓶']),
      a('挡风玻璃', 4.8, ['前挡风玻璃', '汽车挡风玻璃']),
      a('烧杯', 4.0, ['玻璃烧杯']),
      a('弹珠', 4.0, ['玻璃珠', '玻璃弹珠', '玻璃球']),
      a('屏幕', 4.0, ['手机屏幕', '手机屏', '电脑屏幕', '电视屏幕', '显示屏', '屏幕玻璃']),
      a('玻璃碗', 3.6, ['玻璃碗碟']),
      a('放大镜', 3.5, ['玻璃放大镜']),
      a('暖水瓶', 3.2, ['热水瓶', '保温瓶', '玻璃内胆暖水瓶']),
      a('墨镜', 3.0, ['太阳镜', '太阳眼镜']),
      a('望远镜', 2.8, ['玻璃望远镜']),
      a('玻璃锅盖', 2.6, ['锅盖']),
      a('显微镜', 2.4, ['光学显微镜']),
      a('吊灯', 2.4, ['玻璃吊灯']),
      a('玻璃水壶', 2.2, ['玻璃凉水壶']),
      a('培养皿', 2.2, ['玻璃培养皿']),
      a('玻璃茶壶', 2.0, ['玻璃壶']),
      a('手机玻璃', 2.0, ['手机后盖玻璃', '手机盖板']),
      a('烧瓶', 2.0, ['玻璃烧瓶']),
      a('玻璃茶几', 1.9, ['玻璃桌面的茶几']),
      a('玻璃保鲜盒', 1.9, ['玻璃饭盒']),
      a('玻璃盘', 1.8, ['玻璃盘子']),
      a('滴管', 1.8, ['胶头滴管', '玻璃滴管']),
      a('手表表盘', 1.8, ['表盘', '手表玻璃', '表镜']),
      a('量筒', 1.6, ['玻璃量筒']),
      a('量杯', 1.6, ['玻璃量杯']),
      a('玻璃灯罩', 1.6, ['灯罩']),
      a('玻璃饮料瓶', 1.5, ['玻璃饮料瓶']),
      a('玻璃幕墙', 1.4, ['幕墙', '玻璃墙']),
      a('咖啡壶', 1.4, ['玻璃咖啡壶', '分享壶']),
      a('三棱镜', 1.3, ['棱镜', '玻璃棱镜']),
      a('玻璃橱窗', 1.2, ['橱窗']),
      a('烟灰缸', 1.2, ['玻璃烟灰缸']),
      a('玻璃桌面', 1.2, ['玻璃桌', '玻璃桌子']),
      a('玻璃栏杆', 1.1, ['玻璃护栏', '玻璃扶手', '玻璃围栏']),
      a('奶瓶', 1.1, ['玻璃奶瓶']),
      a('玻璃灯管', 1.0, ['灯管', '日光灯', '日光灯管', '荧光灯']),
      a('玻璃台灯', 0.9, ['玻璃灯']),
      a('玻璃砖', 0.9),
      a('玻璃相框', 0.7, ['玻璃相框']),
      a('玻璃风铃', 0.7, ['风铃']),
      a('玻璃转盘', 0.6, ['餐桌转盘']),
      a('载玻片', 0.5, ['载玻片']),
      a('玻璃摆件', 0.5, ['玻璃摆件']),
      a('玻璃糖罐', 0.4, ['玻璃糖果罐']),
      a('盖玻片', 0.3, ['盖玻片']),
      a('滴定管', 0.5, ['玻璃滴定管', '酸式滴定管', '碱式滴定管']),
      a('移液管', 0.5, ['玻璃移液管', '玻璃吸量管']),
      a('分液漏斗', 0.4, ['玻璃分液漏斗']),
      a('玻璃干燥器', 0.35, ['干燥皿', '玻璃干燥皿']),
      a('安瓿', 0.45, ['安瓿瓶', '玻璃安瓿', '安培瓶']),
      a('玻璃注射器', 0.5, ['玻璃针筒']),
      a('实验室冷凝管', 0.35, ['玻璃冷凝管', '冷凝管']),
    ],
    invalidNotes: [
      { match: ['塑料杯'], note: '塑料杯通常是塑料做的。玻璃杯才是玻璃做的。' },
      { match: ['保温杯'], note: '保温杯通常是不锈钢的；除非你说的是玻璃内胆。' },
      { match: ['不锈钢杯', '陶瓷杯', '纸杯', '搪瓷杯'], note: '这个杯子有别的材料，玻璃杯才是玻璃做的。' },
      { match: ['手机'], note: '手机不全是玻璃做的，不过手机屏幕可以算。' },
      { match: ['钻石', '宝石'], note: '钻石是钻石，玻璃是玻璃，别让它们互相碰瓷。' },
    ],
  },
  {
    id: 'animal-brand',
    index: 4,
    category: '品牌联想',
    categoryEn: 'BRAND BRAIN',
    prompt: '说出一个以动物命名的品牌。',
    helper: '吃的、用的、玩的都算。',
    placeholder: '一个品牌……',
    timeLimit: 28,
    answers: [
      a('天猫', 22.0),
      a('宝马', 18.5),
      a('三只松鼠', 12.0),
      a('红牛', 10.5),
      a('大白兔', 9.5, ['大白兔奶糖']),
      a('七匹狼', 8.5),
      a('蒙牛', 8.0),
      a('公牛', 7.5, ['公牛插座']),
      a('森马', 7.0, ['森马服饰']),
      a('搜狗', 6.5),
      a('骆驼', 6.5, ['骆驼牌', '骆驼户外', '骆驼服饰']),
      a('菜鸟', 5.8, ['菜鸟网络', '菜鸟裹裹']),
      a('搜狐', 5.8),
      a('雕牌', 5.8, ['雕牌洗衣粉']),
      a('蚂蚁', 5.6, ['蚂蚁集团', '蚂蚁金服', '蚂蚁财富']),
      a('飞猪', 5.5, ['飞猪旅行']),
      a('周黑鸭', 5.4),
      a('闲鱼', 5.2, ['咸鱼']),
      a('路虎', 5.2),
      a('凤凰', 5.2, ['凤凰牌', '凤凰自行车', '凤凰卫视']),
      a('斗鱼', 5.0),
      a('小熊', 5.0, ['小熊电器']),
      a('虎牙', 4.8),
      a('马蜂窝', 4.8, ['蚂蜂窝']),
      a('海马', 4.8, ['海马汽车', '海马体', '海马体照相馆']),
      a('飞鹤', 4.8, ['飞鹤奶粉']),
      a('白猫', 4.6, ['白猫洗洁精', '白猫集团']),
      a('猫眼', 4.6, ['猫眼电影']),
      a('象印', 4.6),
      a('虎牌', 4.6, ['虎牌保温杯']),
      a('途牛', 4.6, ['途牛旅游']),
      a('盒马', 4.5, ['盒马鲜生']),
      a('牛栏山', 4.4, ['牛栏山二锅头']),
      a('虎扑', 4.4),
      a('喜马拉雅', 4.2),
      a('喜羊羊', 4.2, ['喜羊羊与灰太狼']),
      a('太平鸟', 4.2),
      a('白象', 4.2, ['白象方便面']),
      a('老乡鸡', 4.2),
      a('途虎', 4.0, ['途虎养车']),
      a('驴妈妈', 4.0),
      a('捷豹', 4.0),
      a('野马', 4.0, ['野马汽车', '福特野马']),
      a('马应龙', 3.8),
      a('报喜鸟', 3.8),
      a('老凤祥', 3.8, ['老凤祥银楼']),
      a('斑马', 3.8, ['斑马ai', '斑马英语', '斑马思维']),
      a('小黄鸭', 3.8, ['b duck', 'bduck']),
      a('猎豹', 3.5, ['猎豹移动', '猎豹浏览器']),
      a('悍马', 3.4),
      a('马自达', 3.4),
      a('啄木鸟', 3.4, ['啄木鸟男装']),
      a('蝴蝶', 3.4, ['蝴蝶牌', '蝴蝶缝纫机']),
      a('金丝猴', 3.2, ['金丝猴奶糖']),
      a('贵人鸟', 3.2),
      a('蜂花', 3.2),
      a('狮王', 3.2, ['狮王牙膏']),
      a('鳄鱼', 3.2, ['鳄鱼恤', '卡帝乐鳄鱼']),
      a('考拉', 3.2, ['网易考拉', '考拉海购']),
      a('红蜻蜓', 3.0, ['红蜻蜓皮鞋']),
      a('袋鼠', 3.0, ['袋鼠妈妈', '袋鼠男装']),
      a('鸭鸭', 3.0, ['鸭鸭羽绒服']),
      a('虾米', 3.0, ['虾米音乐']),
      a('虾皮', 3.0, ['shopee']),
      a('鹿角巷', 3.0),
      a('小猪佩奇', 3.0, ['peppa pig']),
      a('大象', 2.8, ['大象安全套', '大象牌']),
      a('雪铁龙', 2.8, ['东风雪铁龙']),
      a('金龙鱼', 2.8, ['金龙鱼粮油']),
      a('猫王', 2.6, ['猫王音响']),
      a('龙湖', 2.6, ['龙湖集团', '龙湖天街']),
      a('熊猫', 2.6, ['熊猫电子', '熊猫乳品', '熊猫直播']),
      a('猫扑', 2.4),
      a('马可波罗', 2.4, ['马可波罗瓷砖']),
      a('麒麟', 2.4, ['麒麟软件', '麒麟啤酒']),
      a('狼爪', 2.4, ['jack wolfskin', '狼爪户外']),
      a('小鸟', 2.2, ['小鸟电动车', '小鸟牌']),
      a('鹰牌', 2.2, ['鹰牌陶瓷', '鹰牌花旗参']),
      a('虎嗅', 2.2, ['虎嗅网']),
      a('银鹭', 2.2, ['银鹭花生牛奶']),
      a('小天鹅', 2.2, ['天鹅', '天鹅电器']),
      a('神龙', 2.0, ['神龙汽车']),
      a('牛客', 2.0, ['牛客网']),
      a('企鹅', 2.0, ['腾讯企鹅', '企鹅电竞', '企鹅fm']),
      a('火狐', 2.0, ['firefox']),
      a('青鸟', 1.8, ['青鸟消防']),
      a('翼虎', 1.8, ['福特翼虎']),
      a('猫人', 1.8, ['猫人内衣']),
      a('熊出没', 1.8, ['熊出没乐园']),
      a('蜂鸟', 1.6, ['蜂鸟网', '蜂鸟摄影']),
      a('兔宝宝', 1.5, ['兔宝宝板材']),
      a('松鼠ai', 1.5, ['松鼠']),
      a('与狼共舞', 1.4),
      a('加拿大鹅', 1.4, ['大鹅', 'canada goose']),
      a('黑猫', 1.4, ['黑猫投诉']),
      a('龙芯', 1.2, ['龙芯中科']),
      a('蚂蚁搬家', 1.2),
      a('蝉妈妈', 1.2, ['蝉妈妈数据']),
      a('金鹰', 1.2, ['金鹰卡通', '金鹰国际']),
      a('黑鲨', 1.0, ['黑鲨手机', '黑鲨科技']),
      a('章鱼', 1.0, ['章鱼tv', '章鱼直播']),
      a('蓝鲸', 0.8, ['蓝鲸财经', '蓝鲸新闻']),
      a('猫途鹰', 0.6, ['tripadvisor']),
      a('牛听听', 0.5),
      a('鲨鱼菲特', 0.4, ['鲨鱼菲特健康餐']),
      a('鲨鱼记账', 0.3),
      a('飞鱼科技', 0.4),
      a('飞马旅', 0.4, ['飞马']),
      a('飞鸽', 0.7, ['飞鸽自行车', '飞鸽牌']),
      a('双飞燕', 0.7, ['双飞燕键盘', 'a4tech']),
    ],
    invalidNotes: [
      { match: ['苹果'], note: '苹果是水果，不是动物——虽然它确实是品牌。' },
      { match: ['小米'], note: '小米是粮食，不是动物——虽然它确实是品牌。' },
      { match: ['华为', '荣耀', 'vivo', 'oppo'], note: '这个名字里没有动物。' },
      { match: ['腾讯'], note: '腾讯的名字里没有动物——它只是养了只企鹅。' },
      { match: ['京东'], note: '京东的名字里没有动物，虽然它的吉祥物是只狗。' },
      { match: ['美团'], note: '美团的名字里没有动物，袋鼠只是它的吉祥物。' },
      { match: ['携程'], note: '携程的名字里没有动物，海豚只是它的吉祥物。' },
      { match: ['河马'], note: '你说的是盒马吧？盒马鲜生里有「马」，河马只是动物。' },
      { match: ['耐克', '阿迪达斯', '星巴克'], note: '这是音译名，名字里没有动物。' },
    ],
  },
  {
    id: 'old-appliance',
    index: 5,
    category: '时代记忆',
    categoryEn: 'THEN & NOW',
    prompt: '说出一种曾经常见、现在很少见的家用电器。',
    helper: '得是家电，而且现在确实少见了。',
    placeholder: '一件老家电……',
    timeLimit: 28,
    answers: [
      a('缝纫机', 14.0, ['缝衣机', '脚踏缝纫机', '老式缝纫机']),
      a('收音机', 16.0, ['半导体', '半导体收音机', '老式收音机']),
      a('录音机', 11.5, ['磁带录音机', '卡带录音机']),
      a('座机', 9.0, ['固定电话', '电话座机', '家用座机', '固定电话机', '座机电话']),
      a('VCD机', 9.0, ['vcd', 'vcd播放机', 'vcd影碟机']),
      a('DVD机', 10.0, ['dvd', 'dvd播放机', 'dvd影碟机']),
      a('饮水机', 7.0, ['桶装水饮水机', '家用饮水机', '桶装饮水机']),
      a('录像机', 6.0, ['磁带录像机', 'vhs']),
      a('复读机', 6.0, ['磁带复读机']),
      a('随身听', 5.5, ['walkman', '磁带随身听', 'mp3随身听']),
      a('影碟机', 4.5, ['evd', 'evd机', '超级vcd', 'svcd']),
      a('黑白电视', 5.0, ['黑白电视机']),
      a('传真机', 5.0, ['传真']),
      a('电熨斗', 3.4, ['熨斗', '老式熨斗']),
      a('电子词典', 3.2, ['电子辞典', '文曲星', '好记星', '快译通', '电子字典']),
      a('学习机', 2.8, ['点读机', '小霸王学习机']),
      a('寻呼机', 2.0, ['bp机', 'bb机', '传呼机', 'call机']),
      a('无绳电话', 2.2, ['子母机', '子母电话']),
      a('热得快', 3.0, ['电热棒', '电热管']),
      a('电炉', 2.6, ['电炉子', '家用电炉']),
      a('留声机', 2.4, ['唱片机', '电唱机', '黑胶唱机']),
      a('组合音响', 2.4, ['家庭音响', '音响组合']),
      a('双缸洗衣机', 2.4, ['双桶洗衣机', '半自动洗衣机', '老式洗衣机']),
      a('空调扇', 1.8, ['冷风扇']),
      a('脱水机', 2.2, ['甩干机', '单缸脱水机']),
      a('显像管电视', 1.2, ['crt电视', 'crt', '大屁股电视', '显像管电视机', '老式电视']),
      a('等离子电视', 1.4, ['等离子', '等离子电视机']),
      a('家庭影院', 1.2, ['dvd家庭影院']),
      a('红白机', 1.5, ['fc', 'fc游戏机']),
      a('小霸王', 1.8, ['小霸王游戏机']),
      a('掌上游戏机', 1.3, ['psp', 'gameboy', 'gb', 'nds', '掌机']),
      a('录音笔', 2.4),
      a('电热杯', 1.2, ['电热开水杯']),
      a('电热水瓶', 0.8, ['电开水瓶']),
      a('鸿运扇', 0.7, ['转页扇']),
      a('吊扇', 1.8, ['吊扇灯']),
      a('背投电视', 0.8, ['背投', '背投电视机']),
      a('3D电视', 0.7, ['3d电视机', '裸眼3d电视']),
      a('曲面电视', 0.5, ['曲面屏电视']),
      a('光波炉', 0.9, ['光波微波炉']),
      a('幻灯机', 0.5, ['胶片放映机']),
      a('激光影碟机', 0.5, ['镭射影碟机', 'ld影碟机', 'ld播放机']),
      a('八轨磁带播放器', 0.2, ['八轨磁带机', '8轨磁带机']),
      a('盘式录音机', 0.35, ['开盘录音机', '开盘机']),
      a('显像管显示器', 0.85, ['crt显示器', '大屁股显示器']),
    ],
    invalidNotes: [
      { match: ['电风扇'], note: '电风扇现在还挺常见，再往前想想。' },
      { match: ['洗衣机'], note: '洗衣机还在你家卫生间里站着呢。' },
      { match: ['手机'], note: '手机不算家用电器。它只是把很多老家电都干没了。' },
      { match: ['空调'], note: '空调还在墙上，而且它冬天也上班。' },
      { match: ['手电筒'], note: '手电筒不算家用电器，虽然它确实越来越少被想起。' },
      { match: ['算盘'], note: '算盘不是家用电器，但它确实够老。' },
      { match: ['电饭煲', '电饭锅'], note: '电饭煲现在天天见，还没退休。' },
      { match: ['微波炉'], note: '微波炉还在厨房里热饭呢。' },
      { match: ['电视机'], note: '电视机还没退休，黑白电视才算。' },
      { match: ['电冰箱', '冰箱'], note: '电冰箱还在厨房里制冷呢。' },
      { match: ['电水壶', '热水壶'], note: '电水壶现在几乎家家都有。' },
      { match: ['电吹风', '吹风机'], note: '吹风机现在还挺忙，每天都在浴室里上班。' },
    ],
  },
  {
    id: 'flightless-bird',
    index: 6,
    category: '自然冷知识',
    categoryEn: 'NATURE NOTICE',
    prompt: '说出一种不会飞的鸟。',
    helper: '家禽也算，但野鸭不算。',
    placeholder: '一种鸟……',
    timeLimit: 28,
    answers: [
      a('企鹅', 25.0, ['帝企鹅', '王企鹅', '小企鹅', '小蓝企鹅', '阿德利企鹅', '帽带企鹅', '跳岩企鹅', '麦哲伦企鹅', '洪堡企鹅', '加岛企鹅', '黄眼企鹅', '斑嘴环企鹅']),
      a('鸵鸟', 21.0, ['非洲鸵鸟']),
      a('家鸡', 11.0, ['鸡', '公鸡', '母鸡', '小鸡', '土鸡', '老母鸡', '肉鸡', '家鸡', '芦花鸡', '三黄鸡', '乌鸡', '乌骨鸡']),
      a('渡渡鸟', 4.8, ['dodo']),
      a('鸸鹋', 3.8, ['澳洲鸵鸟']),
      a('几维鸟', 3.4, ['几维', '奇异鸟', '鹬鸵', 'kiwi']),
      a('家鸭', 4.0, ['鸭子', '家鸭', '麻鸭', '北京鸭', '樱桃谷鸭']),
      a('家鹅', 2.8, ['鹅', '家鹅', '白鹅', '狮头鹅', '大白鹅']),
      a('火鸡', 2.0, ['家火鸡']),
      a('鹤鸵', 1.8, ['食火鸡']),
      a('美洲鸵', 1.4, ['美洲鸵鸟']),
      a('恐鸟', 0.9, ['moa']),
      a('象鸟', 0.3, ['隆鸟']),
      a('大海雀', 0.25, ['大海雀鸟']),
      a('鸮鹦鹉', 0.4, ['卡卡波', 'kakapo', '鸮面鹦鹉']),
      a('弱翅鸬鹚', 0.1, ['加拉帕戈斯鸬鹚', '不会飞的鸬鹚']),
      a('恐鹤', 0.15, ['骇鸟', '恐怖鸟']),
      a('新西兰秧鸡', 0.1, ['weka', '威卡秧鸡', '维卡秧鸡']),
      a('斯蒂芬岛鹪鹩', 0.1, ['斯岛鹪鹩']),
      a('伊纳克塞瑟布尔岛秧鸡', 0.15, ['特里斯坦秧鸡', '不达岛秧鸡']),
      a('塔卡黑秧鸡', 0.2, ['南岛秧鸡', '塔卡赫秧鸡', '南秧鸡']),
      a('的的喀喀湖䴙䴘', 0.15, ['的的喀喀湖鸊鷉', '短翅鸊鷉', '短翅䴙䴘']),
      a('坎贝尔岛鸭', 0.15, ['坎贝尔鸭', '坎岛鸭']),
      a('奥克兰岛鸭', 0.15, ['奥克兰鸭']),
    ],
    invalidNotes: [
      { match: ['蝙蝠'], note: '蝙蝠不是鸟，是哺乳动物。' },
      { match: ['野鸭'], note: '野鸭会飞。家鸭才不太会飞。' },
      { match: ['蜂鸟'], note: '蜂鸟不但会飞，还是倒着飞的高手。' },
      { match: ['火烈鸟'], note: '火烈鸟会飞，只是喜欢排队走。' },
      { match: ['孔雀'], note: '孔雀会飞，虽然飞得不太远。' },
      { match: ['大雁'], note: '大雁不但会飞，还很会排队。' },
      { match: ['鸬鹚'], note: '鸬鹚会飞，只是捉鱼时比较忙。' },
      { match: ['袋鼠'], note: '袋鼠不会飞，但它也不是鸟。' },
      { match: ['鲸鱼', '海豚'], note: '它不会飞，但它也不是鸟。' },
    ],
  },
  {
    id: 'summer-only',
    index: 7,
    category: '季节限定',
    categoryEn: 'SUMMER ONLY',
    prompt: '说出一种通常只在夏天出现的东西。',
    helper: '食物、物品、自然现象都行。',
    placeholder: '一个夏日限定……',
    timeLimit: 28,
    answers: [
      a('西瓜', 22.0, ['冰西瓜']),
      a('雪糕', 15.0, ['冰糕', '雪糕']),
      a('冰淇淋', 14.0, ['冰激凌', '冰激淋', '冰淇凌', '甜筒']),
      a('冰棍', 11.0, ['棒冰', '冰棒']),
      a('短袖', 11.5, ['短袖t恤', '短袖衫', '半袖']),
      a('暑假', 10.5),
      a('凉席', 9.0),
      a('空调被', 2.2, ['夏凉被']),
      a('花露水', 8.0, ['六神花露水']),
      a('防晒霜', 8.5, ['防晒乳']),
      a('短裤', 8.5, ['大裤衩', '热裤']),
      a('荷花', 8.0, ['莲花']),
      a('蚊帐', 7.5),
      a('泳衣', 7.5, ['泳装', '游泳衣']),
      a('风扇', 7.0, ['电风扇', '电扇']),
      a('蚊香', 7.0, ['电蚊香', '蚊香液', '盘蚊香']),
      a('知了', 7.0, ['蝉']),
      a('裙子', 7.0, ['连衣裙', '短裙', '半身裙']),
      a('墨镜', 6.8, ['太阳镜', '太阳眼镜']),
      a('凉鞋', 6.5, ['凉拖', '夹脚拖']),
      a('荔枝', 6.0),
      a('蚊子', 6.0),
      a('比基尼', 1.2),
      a('萤火虫', 5.2),
      a('雷阵雨', 4.8, ['雷雨']),
      a('遮阳伞', 4.8, ['太阳伞', '阳伞']),
      a('台风', 4.6),
      a('竹席', 4.6),
      a('泳镜', 2.0, ['游泳镜']),
      a('游泳圈', 3.2, ['泳圈']),
      a('水枪', 3.0),
      a('背心', 4.2, ['吊带', '吊带衫']),
      a('小龙虾', 4.2, ['麻辣小龙虾']),
      a('人字拖', 4.0, ['夹脚拖鞋']),
      a('荷叶', 4.0),
      a('蜻蜓', 4.0),
      a('彩虹', 3.2),
      a('西瓜汁', 2.4, ['鲜榨西瓜汁']),
      a('杨梅', 4.0),
      a('桃子', 3.6),
      a('枇杷', 2.4),
      a('酸梅汤', 2.6),
      a('冰粉', 2.8),
      a('绿豆汤', 3.0),
      a('刨冰', 3.0, ['绵绵冰', '炒冰']),
      a('栀子花', 3.2, ['栀子']),
      a('茉莉花', 3.0, ['茉莉']),
      a('向日葵', 3.6),
      a('绣球花', 2.4),
      a('凤凰花', 1.2),
      a('蓝花楹', 1.0),
      a('合欢花', 1.0),
      a('草帽', 2.8, ['遮阳帽', '太阳帽', '防晒帽']),
      a('防晒衣', 2.2),
      a('冰可乐', 1.6, ['冰阔落', '冰镇可乐']),
      a('蒲扇', 1.8, ['扇子']),
      a('梅雨', 2.8, ['梅雨季', '黄梅天']),
      a('三伏天', 3.0, ['三伏', '伏天']),
      a('暴雨', 3.2),
      a('桑拿天', 1.8),
      a('中暑', 3.2),
      a('痱子', 3.0),
      a('痱子粉', 2.2, ['爽身粉']),
      a('苍蝇', 2.8),
      a('青蛙', 3.4),
      a('蝌蚪', 2.8),
      a('蟋蟀', 1.8, ['蛐蛐']),
      a('蚂蚱', 2.0, ['蝗虫']),
      a('风油精', 3.4),
      a('清凉油', 2.0),
      a('泳池', 3.0, ['游泳池']),
      a('草席', 2.8),
      a('麻将席', 1.8),
      a('冰丝席', 0.8),
      a('竹躺椅', 1.0, ['躺椅']),
      a('莲蓬', 2.4),
      a('莲子', 2.4),
      a('冰镇饮料', 1.4),
      a('冰红茶', 1.4),
      a('樱桃', 2.8),
      a('甜瓜', 1.8, ['香瓜']),
      a('芒果', 2.0),
      a('冰袖', 1.3, ['防晒冰袖', '冰丝袖套']),
      a('杨梅汤', 0.6, ['冰镇杨梅汤']),
      a('绿豆冰棒', 1.1, ['绿豆棒冰', '绿豆冰棍']),
      a('西瓜冰沙', 0.9, ['西瓜刨冰']),
      a('蝉蜕', 0.8, ['蝉壳', '知了壳']),
    ],
    invalidNotes: [
      { match: ['空调'], note: '空调冬天制热也很忙，不算只在夏天出现。' },
      { match: ['雨伞'], note: '雨伞一年四季都要上班。' },
      { match: ['火锅'], note: '火锅冬天更受欢迎，夏天也没下班。' },
      { match: ['寒假'], note: '寒假是冬天的，暑假才是夏天的。' },
      { match: ['冰'], note: '冰一年四季都有，别让冰箱伤心。' },
      { match: ['雪'], note: '雪是冬天的常驻嘉宾。' },
      { match: ['围巾'], note: '围巾是冬天的常驻嘉宾，偶尔在空调房里客串。' },
      { match: ['冰箱'], note: '冰箱一年四季都在工作。' },
    ],
  },
];

const CHALLENGE_PACKS = [...ROTATING_PACKS, ORIGINAL_PACK];
const ROTATION_START = '2026-12-17';
const ROTATION_EPOCH = Date.parse(ROTATION_START);
const DAY_MS = 86_400_000;

const KNOWLEDGE_START = '2026-12-17';
const EXPANSION_START = '2026-12-18';
const EXPANSION_EPOCH = Date.parse(EXPANSION_START);
const ACCESSIBLE_MUSEUM_START = '2026-12-18';
export type GameMode = 'classic' | 'museum';
export const BANK_VERSION = '5';
export const KNOWLEDGE_BANK_VERSION = '4';
export const ROTATION_BANK_VERSION = '3';
export const MUSEUM_BANK_VERSION = 'museum-2';
export const ACCESSIBLE_MUSEUM_VERSION = 'museum-3';
export const FIRST_MUSEUM_BANK_VERSION = 'museum-1';
export const LEGACY_BANK_VERSION = '2';
const PUBLISHED_VERSIONS = { classic: 'live-classic', museum: 'live-museum' } as const;

export function publishedBankVersion(mode: GameMode): string {
  return PUBLISHED_VERSIONS[mode];
}

export function isPublishedBank(version: unknown): version is string {
  return typeof version === 'string' && /^live-(?:classic|museum)(?:-[a-f0-9]{32})?$/u.test(version);
}
export const QUESTIONS_PER_CHALLENGE = ORIGINAL_PACK.length;
export const TOTAL_SCORE = QUESTIONS_PER_CHALLENGE * 100;
const expandedClassicPacks = [...CLASSIC_EXPANSION, ...CHALLENGE_PACKS];
const expandedMuseumPacks = [...MUSEUM_EXPANSION, ...MUSEUM_PACKS];
export const QUESTION_BANK = [...expandedClassicPacks.flat(), ...expandedMuseumPacks.flat(), ...ACCESSIBLE_MUSEUM_PACKS.flat()];

const [first, second, third, fourth] = CHALLENGE_PACKS;
// Alternating between disjoint pools prevents overlap across consecutive dates.
const pools = [[...first, ...third], [...second, ...fourth]];
const calendar = Array.from({ length: QUESTIONS_PER_CHALLENGE }, (_, shift) =>
  CHALLENGE_PACKS.map((_, dayInBlock) => {
    const pool = pools[dayInBlock % 2];
    const start = shift + Math.floor(dayInBlock / 2) * QUESTIONS_PER_CHALLENGE;
    return Array.from({ length: QUESTIONS_PER_CHALLENGE }, (_, index) => ({
      ...pool[(start + index) % pool.length],
      index: index + 1,
    }));
  }),
).flat();

// Partition each block into two pools. The stride within each pool keeps
// consecutive days disjoint, including the boundary between calendar cycles.
function buildExpandedCalendar(packs: readonly (readonly Question[])[]): readonly (readonly Question[])[] {
  const dayWidth = QUESTIONS_PER_CHALLENGE;
  const groups = [
    packs.filter((_, index) => index % 2 === 0).flat(),
    packs.filter((_, index) => index % 2 === 1).flat(),
  ];
  return Array.from({ length: dayWidth }, (_, shift) =>
    packs.map((_, dayInBlock) => {
      const pool = groups[dayInBlock % 2];
      const start = (shift * (pool.length / dayWidth)) + Math.floor(dayInBlock / 2) * dayWidth;
      return Array.from({ length: dayWidth }, (_, index) => ({
        ...pool[(start + index) % pool.length], index: index + 1,
      }));
    }),
  ).flat();
}

const expandedClassicCalendar = buildExpandedCalendar(expandedClassicPacks);
const expandedMuseumCalendar = buildExpandedCalendar(expandedMuseumPacks);
const accessibleMuseumCalendar = buildExpandedCalendar(ACCESSIBLE_MUSEUM_PACKS);

export function defaultBankVersion(dayKey: string, mode: GameMode = 'classic'): string {
  if (mode === 'museum') {
    if (dayKey >= ACCESSIBLE_MUSEUM_START) return ACCESSIBLE_MUSEUM_VERSION;
    return dayKey >= EXPANSION_START ? MUSEUM_BANK_VERSION : FIRST_MUSEUM_BANK_VERSION;
  }
  if (dayKey >= EXPANSION_START) return BANK_VERSION;
  if (dayKey >= KNOWLEDGE_START) return KNOWLEDGE_BANK_VERSION;
  return dayKey < ROTATION_START ? LEGACY_BANK_VERSION : ROTATION_BANK_VERSION;
}

export function modeForBank(version: unknown): GameMode {
  return version === FIRST_MUSEUM_BANK_VERSION || version === MUSEUM_BANK_VERSION ||
    version === ACCESSIBLE_MUSEUM_VERSION || (isPublishedBank(version) && version.startsWith(PUBLISHED_VERSIONS.museum))
    ? 'museum' : 'classic';
}

export function usesConcepts(version: unknown): boolean {
  return isPublishedBank(version) || modeForBank(version) === 'museum' ||
    version === BANK_VERSION || version === KNOWLEDGE_BANK_VERSION;
}

export function answerLimitForBank(version: unknown): number {
  return usesConcepts(version) ? 64 : ANSWER_LIMIT;
}

export function isBankVersion(version: unknown): version is string {
  return version === LEGACY_BANK_VERSION || version === ROTATION_BANK_VERSION || usesConcepts(version);
}

export function bankWasAvailable(dayKey: string, version: string): boolean {
  if (version === ACCESSIBLE_MUSEUM_VERSION) return dayKey >= ACCESSIBLE_MUSEUM_START;
  if (version === BANK_VERSION || version === MUSEUM_BANK_VERSION) return dayKey >= EXPANSION_START;
  if (version === KNOWLEDGE_BANK_VERSION) return dayKey >= KNOWLEDGE_START;
  return true;
}

// A YYYY-MM-DD key already denotes a Shanghai calendar date. Subtracting UTC
// representations of two keys keeps selection independent of device timezone.
export function questionsForDay(dayKey: string, version = defaultBankVersion(dayKey)): readonly Question[] {
  if (version === LEGACY_BANK_VERSION) return ORIGINAL_PACK;
  if (version === ACCESSIBLE_MUSEUM_VERSION) {
    const offset = (Date.parse(dayKey) - Date.parse(ACCESSIBLE_MUSEUM_START)) / DAY_MS;
    const length = accessibleMuseumCalendar.length;
    return accessibleMuseumCalendar[((offset % length) + length) % length];
  }
  const expanded = version === BANK_VERSION || version === MUSEUM_BANK_VERSION;
  const dayOffset = (Date.parse(dayKey) - (expanded ? EXPANSION_EPOCH : ROTATION_EPOCH)) / DAY_MS;
  const museum = modeForBank(version) === 'museum';
  const schedule = expanded ? (museum ? expandedMuseumCalendar : expandedClassicCalendar) : (museum ? MUSEUM_PACKS : calendar);
  return schedule[((dayOffset % schedule.length) + schedule.length) % schedule.length];
}
export const ANSWER_LIMIT = 18;
export const SCORE_VERSION = 'v1 · 预设稀有度';
