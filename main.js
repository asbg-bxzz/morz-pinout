'use strict';

/* ============================================================
 * morz-pinout — vendor (纯 window.pinout) + Morz SDK 适配
 * vendor 代码内联，在 renderer 里 window.pinout 自动可用
 * 本文件只通过 module.exports = { activate } 暴露给 Morz
 * ============================================================ */

/* ===== vendor ===== */

'use strict';
/* =====================================================================
 * 航空插头 / DB 接口 针脚功能配置预览工具
 * 单文件应用：原生 JS + SVG 渲染，导出 PNG / SVG / 剪贴板 / 打印
 * ===================================================================== */

/* ---------------- 常量与型号库 ---------------- */
var SVGNS = 'http://www.w3.org/2000/svg';
var FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "SimHei", sans-serif';
var LS_KEY = 'aviconn-tool-v1';

/* 线色代号：名称按 IEC 60757 / GB 7947 的基本色，代号为常用两字母缩写
   （紫色的 IEC 代号为 VI，此处沿用国内习惯写法 PU；青 CY 为常用的区分色） */
var COLORS = [
  { code: 'RD',   name: '红',   hex: '#D32F2F' },
  { code: 'BN',   name: '棕',   hex: '#6D4C41' },
  { code: 'OG',   name: '橙',   hex: '#EF6C00' },
  { code: 'YE',   name: '黄',   hex: '#F9A825' },
  { code: 'GN',   name: '绿',   hex: '#2E7D32' },
  { code: 'BU',   name: '蓝',   hex: '#1565C0' },
  { code: 'PU',   name: '紫',   hex: '#8E24AA' },
  { code: 'GY',   name: '灰',   hex: '#757575' },
  { code: 'WH',   name: '白',   hex: '#FFFFFF' },
  { code: 'BK',   name: '黑',   hex: '#212121' },
  { code: 'YEGN', name: '黄绿', hex: '#7CB342' },
  { code: 'PK',   name: '粉',   hex: '#EC407A' },
  { code: 'CY',   name: '青',   hex: '#00ACC1' },
  /* 网线用的「白底彩条」四色（T568A/B 记作 white/orange 一类）。
     图例与针脚是单色块，无法画彩条，故用浅色代替，名称保留「橙白」等写法。 */
  { code: 'OGW',  name: '橙白', hex: '#FFE0B2' },
  { code: 'GNW',  name: '绿白', hex: '#C8E6C9' },
  { code: 'BUW',  name: '蓝白', hex: '#BBDEFB' },
  { code: 'BNW',  name: '棕白', hex: '#D7CCC8' }
];
var COLOR_MAP = {};
COLORS.forEach(function (c) { COLOR_MAP[c.code] = c; });

/* GX 系列圆形航空插头（GX12/16/20/25/30 五个壳体号）。
   芯数范围、接触件排布、额定电流、接触件直径与螺纹数据取自厂家目录
   （Shoptronica《GX Series Aviation Connector》pp.11~19 / Probots《GX Connector Catalogue》），
   并对照目录实物照片核对：GX25-5 无中心针、GX25-6 为 5 环 + 中心、GX20-12 为外 8 + 内 4 双环。
   GX30 见 Shoptronica p.17~19（Ø30、M29×1、2~14 芯；6 芯及以下 500V，7 芯起 400V）。 */

/* 目录排布规律：≤5 芯单环；6~9 芯外环 + 中心针；10 芯以上外环 8 针 + 内环（双环密排） */
function gxRings(n) {
  if (n <= 1) return [1];
  if (n <= 5) return [n];
  if (n <= 9) return [n - 1, 1];
  return [8, n - 8];
}

var GX_SHELLS = [
  { key: 'GX12', dia: 12, max: 7, volt: 250, thread: 'M13×1', panel: 'M12×1',
    amp: [5, 5, 5, 5, 5, 5], contact: ['1.2', '1.2', '1.2', '1.2', '1.2', '1.2'],
    catMax: 6, note: '目录列 2~6 芯，7 芯为市场常见规格' },
  { key: 'GX16', dia: 16, max: 10, volt: 250, thread: 'M16×1', panel: 'M16×0.75',
    amp: [7, 7, 5, 5, 4, 4, 4, 4, 4], contact: ['2.5', '2.5', '2.5', '2.5', '2.5', '2.5', '2.5', '2.5', '2.5'],
    catMax: 8, note: '目录列 2~8 芯，9/10 芯为市场常见规格' },
  { key: 'GX20', dia: 20, max: 12, volt: 400, thread: 'M19×1', panel: 'M19×1',
    amp: [10, 10, 10, 7, 5, 5, 5, 5, 5, 5, 5],
    contact: ['2.5', '2.5', '2.5', '2', '1.2', '1.2', '1.2', '1.2', '1.2', '1.2', '1.2'],
    catMax: 12, catSkip: [11], note: '目录未列 11 芯' },
  { key: 'GX25', dia: 25, max: 12, volt: 400, thread: 'M25×1.25', panel: 'M25×1.25',
    amp: [25, 25, 25, 15, 15, 15, 10, 7, 7, 5, 5],
    contact: ['3.5', '3.5', '3.5', '3', '3', '3', '3', '2', '2', '1.5', '1.5'],
    catMax: 12, note: '' },
  /* GX30 耐压分两档：2~6 芯 500V、7 芯起 400V（同一壳体号内不同），故用 volts 逐芯给出。
     目录 p.17 两种尾部螺纹：插头耦合 M29×1、面板座 M25×1（面板座本体 Ø25 + 锁紧螺母 Ø33） */
  { key: 'GX30', dia: 30, max: 14, volt: 400, thread: 'M29×1', panel: 'M25×1',
    amp: [25, 25, 25, 25, 20, 20, 20, 20, 15, 15, 15, 15, 15],
    contact: ['3.5', '3.5', '3.5', '3.5', '3', '3', '3', '3', '2.5', '2.5', '2.5', '2.5', '2.5'],
    volts: [500, 500, 500, 500, 500, 400, 400, 400, 400, 400, 400, 400, 400],
    catMax: 14, catSkip: [9, 11, 13], note: '目录列 2~8、10、12、14 芯，9/11/13 芯按相邻档给出' }
];

var CIRCLE_LIB = [];
GX_SHELLS.forEach(function (s) {
  for (var n = 2; n <= s.max; n++) {
    var i = n - 2;
    CIRCLE_LIB.push({
      id: s.key + '-' + n, dia: s.dia, pins: n, rings: gxRings(n),
      amp: s.amp[i], volt: s.volts ? s.volts[i] : s.volt, contact: s.contact[i],
      thread: s.thread, panel: s.panel,
      note: (n > s.catMax || (s.catSkip || []).indexOf(n) >= 0) ? s.note : ''
    });
  }
});

/* D-Sub 型号库：rows 为每行针数（自上行到下行）。
   行分布与编号方向照 Amphenol Pcd《MIL-DTL-24308 D-Sub Connectors》目录 p.6
   「INSERT ARRANGEMENTS」逐图核对：常规密度 9=5+4 / 15=8+7 / 25=13+12 / 37=19+18 / 50=17+16+17，
   高密度 15=5+5+5 / 26=9+9+8 / 44=15+15+14 / 62=21+21+20 / 78=20+19+20+19 / 104=21+21+21+21+20；
   每行都自左向右连续编号（非蛇形），母头针孔面为其镜像（目录原文：
   "Markings are shown from pin insert front. Socket inserts are opposite."）。
   壳体号照同一目录 p.4「Shell Size」表：1=09/15、2=15/26、3=25/44、4=37/62、5=50/78、6=–/104。
   canon 为 Cannon/规范惯用型号名（DB9 一类是市场俗称，规范写作 DE-9），aka 为市场常见俗称（便于搜索）。 */
var DB_LIB = [
  { id: 'DB9',   rows: [5, 4],          canon: 'DE-9（壳体 1）',                 aka: '' },
  { id: 'DB15',  rows: [8, 7],          canon: 'DA-15（壳体 2）',                aka: '' },
  { id: 'DB25',  rows: [13, 12],        canon: 'DB-25（壳体 3）',                aka: '' },
  { id: 'DB37',  rows: [19, 18],        canon: 'DC-37（壳体 4）',                aka: '' },
  { id: 'DB50',  rows: [17, 16, 17],    canon: 'DD-50（壳体 5）',                aka: '' },
  { id: 'HD15',  rows: [5, 5, 5],       canon: 'DE-15 高密度（壳体 1，VGA）',     aka: 'DB15（三排）' },
  { id: 'HD26',  rows: [9, 9, 8],       canon: 'DA-26 高密度（壳体 2）',          aka: 'DB26' },
  { id: 'HD44',  rows: [15, 15, 14],    canon: 'DB-44 高密度（壳体 3）',          aka: 'DB44' },
  { id: 'HD62',  rows: [21, 21, 20],    canon: 'DC-62 高密度（壳体 4）',          aka: 'DB62' },
  { id: 'HD78',  rows: [20, 19, 20, 19], canon: 'DD-78 高密度（壳体 5）',         aka: 'DB78' },
  /* 104 位为壳体 6 唯一型号（只有高密度）。目录 p.6 该图用的是孔座符号（圆圈带横线），
     是孔座视图；按同页注记「Socket inserts are opposite」，公头针孔面为其镜像，
     编号仍每行自左向右（1 在最左），本工具的母座视图镜像后自然与目录图一致。 */
  { id: 'HD104', rows: [21, 21, 21, 21, 20], canon: '高密度 104（壳体 6）',       aka: 'DB104' }
];

/* 网口 / 水晶头：RJ45 即 8P8C（8 位 8 触点，IEC 60603-7 接口）。
   编号方向照 Wikipedia「Modular connector」：正面看（卡扣朝下）**网口 1 号在左、水晶头 1 号在右**，
   两者互为镜像，对插时 n↔n；压线时把水晶头翻到金手指面（本工具的「端接面」视图）则 1 号在左。

   端接方式与焊接无关（2026-10-28 核实）：
   - 水晶头（公）：8 个 IDC 绝缘位移触点。线从尾部插进对应槽，压接钳一次压下，
     刀口刺破线皮直接咬住铜芯，不剥线、不焊、也不单独压端子（Greenconn / BZOOC 的 IDC 说明；
     trueCABLE、Access Communications 的 Cat6 压接步骤）。
   - 信息模块 / 配线架（母）：110 打线端子，用 110 打线刀把线芯压进槽内（免工具模块用压盖），同样免焊
     （AMPCOM keystone 指南；思科/FS 的中文打线教程）。
   - Cat6 水晶头多一个分线架（load bar），先穿线再整体压接；Cat6 线中心的十字骨架要剪掉。
   - 屏蔽线另有排流线/铝箔，需与屏蔽水晶头的金属壳（燕尾夹）压接接地（华为《制作屏蔽网线》）。

   线序由 TIA/EIA-568 规定，T568B（橙白·橙·绿白·蓝·蓝白·绿·棕白·棕）与
   T568A（交换橙、绿两对）只差这两对；蓝对恒在 4/5、棕对恒在 7/8。1000BASE-T 四对全用，
   10/100BASE-TX 只用 1/2 与 3/6。注意绿对在 T568B 里被 4/5 的蓝对隔开（3、6 跨接），这是 568 的正常排法。 */
var RJ45_LIB = [
  { id: 'RJ45', pins: 8, canon: '8P8C（IEC 60603-7）', aka: '网口 水晶头 以太网 网线 8P8C' }
];

/* 4 个线对：tip 为白底彩条（T568 记作 white/xxx，1000BASE-T 记作 +），ring 为实色（−）。
   pair 号为 TIA-568 的线对编号：1=蓝、2=橙、3=绿、4=棕。 */
var RJ45_PAIRS = [
  { no: 1, name: '蓝对', short: '蓝', tip: 'BUW', ring: 'BU', hex: '#1565C0' },
  { no: 2, name: '橙对', short: '橙', tip: 'OGW', ring: 'OG', hex: '#EF6C00' },
  { no: 3, name: '绿对', short: '绿', tip: 'GNW', ring: 'GN', hex: '#2E7D32' },
  { no: 4, name: '棕对', short: '棕', tip: 'BNW', ring: 'BN', hex: '#6D4C41' }
];

/* 标准线序（触点 1→8）。T568A/B 预设必须与此表一致（单测会比对）。 */
var RJ45_ORDER = {
  B: ['OGW', 'OG', 'GNW', 'BU', 'BUW', 'GN', 'BNW', 'BN'],
  A: ['GNW', 'GN', 'OGW', 'BU', 'BUW', 'OG', 'BNW', 'BN']
};

/* 每对允许占用的触点位置：蓝对固定 4/5、棕对固定 7/8；橙、绿对在 568A/B 下互换 1/2 与 3/6。 */
var RJ45_PAIR_SLOTS = {
  1: [[4, 5]],
  2: [[1, 2], [3, 6]],
  3: [[1, 2], [3, 6]],
  4: [[7, 8]]
};

/* 型号下拉标签：D-Sub 带俗称，便于按「DB44」之类叫法查找 */
function dbLabel(m) {
  var n = m.rows.reduce(function (a, b) { return a + b; }, 0);
  return m.id + '（' + n + '芯 · ' + m.rows.join('+') + (m.aka ? ' · 俗称 ' + m.aka : '') + '）';
}

/* 型号俗称检索文本：库内型号返回 id + 俗称 + 规范名，供左栏筛选匹配 */
function modelAliasText(model) {
  for (var i = 0; i < DB_LIB.length; i++) {
    if (DB_LIB[i].id === model) return DB_LIB[i].id + ' ' + (DB_LIB[i].aka || '') + ' ' + DB_LIB[i].canon;
  }
  for (var j = 0; j < RJ45_LIB.length; j++) {
    if (RJ45_LIB[j].id === model) return RJ45_LIB[j].id + ' ' + (RJ45_LIB[j].aka || '') + ' ' + RJ45_LIB[j].canon;
  }
  return '';
}

/* 针脚功能预设：entries 为 { name, color }，颜色为行业常用约定（可勾选「仅名称」不填色） */
var PIN_PRESETS = [
  { id: 'rs232_9',  label: 'RS-232 (DB9)',  entries: [
    { name: 'DCD 载波检测', color: 'PK' }, { name: 'RXD 接收数据', color: 'WH' }, { name: 'TXD 发送数据', color: 'GY' },
    { name: 'DTR 终端就绪', color: 'GN' }, { name: 'GND 信号地', color: 'BK' }, { name: 'DSR 设备就绪', color: 'CY' },
    { name: 'RTS 请求发送', color: 'YE' }, { name: 'CTS 允许发送', color: 'OG' }, { name: 'RI 振铃指示', color: 'PU' } ] },
  /* DB25 按 EIA-232-D / TIA-232-F（ISO 2110）分配，逐针核对 Camiresearch《The RS232 Standard》、
     Aggsoft、PBXdom 三份资料：1~8、12~22 完全一致；9/10/11 三份都记为「保留给测试 / 未分配」，
     老式资料把 9 与 11（或 10）写作 ±12V 测试电压，故此处只标「测试保留 / 未分配」不标极性；
     24 = 外部时钟 ETC(XCK, DTE→DCE)，25 = 测试模式 TM（个别资料记 TI 或未分配）。 */
  { id: 'rs232_25', label: 'RS-232 (DB25)', entries: [
    { name: 'PGND 保护地', color: 'YEGN' }, { name: 'TXD 发送', color: 'GY' }, { name: 'RXD 接收', color: 'WH' },
    { name: 'RTS 请求发送', color: 'YE' }, { name: 'CTS 允许发送', color: 'OG' }, { name: 'DSR 设备就绪', color: 'CY' },
    { name: 'GND 信号地', color: 'BK' }, { name: 'DCD 载波检测', color: 'PK' }, { name: '测试保留(+V)', color: '' },
    { name: '测试保留(-V)', color: '' }, { name: '未分配', color: '' }, { name: 'S.CD 次载波检测', color: '' },
    { name: 'S.CTS 次允许发送', color: '' }, { name: 'S.TXD 次发送', color: '' }, { name: 'TC 发送时钟', color: '' },
    { name: 'S.RXD 次接收', color: '' }, { name: 'RC 接收时钟', color: '' }, { name: 'LL 本地环回', color: '' },
    { name: 'S.RTS 次请求发送', color: '' }, { name: 'DTR 终端就绪', color: 'GN' }, { name: 'RL 远程环回', color: '' },
    { name: 'RI 振铃指示', color: 'PU' }, { name: 'DRS 速率选择', color: '' }, { name: 'ETC 外部时钟', color: '' },
    { name: 'TM 测试模式', color: '' } ] },
  /* TIA/EIA-485 两线半双工。Modbus.org《MODBUS over serial line V1.02》§3.5.1「2W-MODBUS
     RJ45 and 9-pin D-shell Pinouts」规定的 9 芯 D 壳接法：9=D0=A(A-)、5=D1=B(B+)、
     1=Common(C/C') 公共端、2=VP(+5~24V 远端供电，推荐)、3=PMC(端口模式控制，选用)。
     极性判据：空闲/逻辑 1 时 B 电位高于 A（部分资料把 A/B 正负写反，以此为准）。
     串口卡类厂商另多用 1+6=D+、2+7=D-、5=GND（Brainboxes 手册），故保留下面一条「厂商常见」。 */
  { id: 'rs485_modbus', label: 'RS-485 Modbus 规范 (DB9)', entries: [
    { name: "COM 公共端", color: 'BK' }, { name: 'VP +5~24V', color: 'RD' }, { name: 'PMC 模式控制', color: '' },
    { name: '', color: '' }, { name: 'B (D+)', color: 'YE' }, { name: '', color: '' },
    { name: '', color: '' }, { name: '', color: '' }, { name: 'A (D-)', color: 'GN' } ] },
  { id: 'rs485',      label: 'RS-485 厂商常见 (DB9)', entries: [
    { name: '', color: '' }, { name: 'DATA- (A)', color: 'GN' }, { name: 'DATA+ (B)', color: 'YE' },
    { name: '', color: '' }, { name: 'GND', color: 'BK' }, { name: '', color: '' },
    { name: '', color: '' }, { name: '', color: '' }, { name: 'SHLD 屏蔽', color: 'GY' } ] },
  /* CANopen 9 芯 D 壳按 CiA 303-1 v1.7 表 4：2=CAN_L、3=CAN_GND、5=CAN_SHLD（可选屏蔽）、
     6=可选地（模块内部与 3 相连）、7=CAN_H、9=CAN_V+（可选外部供电）；1/4/8 保留，
     需要 error line 时用 8。该推荐标准规定针号分配但不规定线色，下面的颜色为常用做法，可自行改。 */
  { id: 'can',      label: 'CANopen (DB9, CiA 303-1)',      entries: [
    { name: '保留', color: '' }, { name: 'CAN_L', color: 'YE' }, { name: 'CAN_GND', color: 'BK' },
    { name: '保留', color: '' }, { name: 'CAN_SHLD 屏蔽', color: 'GY' }, { name: 'GND 可选地', color: 'BK' },
    { name: 'CAN_H', color: 'GN' }, { name: '保留(error line)', color: '' }, { name: 'CAN_V+', color: 'RD' } ] },
  /* 增量编码器（线驱动 A/B/Z 差分对）——通用记法，非标准针序：各品牌针序与电平（5V/TTL、
     线驱动、推挽）差异很大；现代伺服多为「串行绝对值」编码器（如 BiSS/EnDat/尼康），
     针脚定义必须查该型号手册。颜色为常见配对做法。 */
  { id: 'enc6',     label: '增量编码器 6 线（线驱动）', entries: [
    { name: 'A+', color: 'OG' }, { name: 'A-', color: 'OG' }, { name: 'B+', color: 'YE' },
    { name: 'B-', color: 'YE' }, { name: 'Z+', color: 'PU' }, { name: 'Z-', color: 'PU' } ] },
  { id: 'enc8',     label: '增量编码器 + 电源 8 线', entries: [
    { name: 'A+', color: 'OG' }, { name: 'A-', color: 'OG' }, { name: 'B+', color: 'YE' },
    { name: 'B-', color: 'YE' }, { name: 'Z+', color: 'PU' }, { name: 'Z-', color: 'PU' },
    { name: '+5V', color: 'RD' }, { name: '0V', color: 'BU' } ] },
  /* 三相电机：U/V/W 用 IEC 60446 / IEC 60204-1 协调后的 棕/黑/灰，PE 用黄绿；
     国内现场仍常见 黄/绿/红（老相色），如按现场习惯请自行改色。 */
  { id: 'motor4',   label: '三相电机 4 芯', entries: [
    { name: 'U 相', color: 'BN' }, { name: 'V 相', color: 'BK' }, { name: 'W 相', color: 'GY' }, { name: 'PE 保护地', color: 'YEGN' } ] },
  /* 24V 直流：按传感器/IEC 面板习惯 棕=+24V、蓝=0V（现场也常用红/黑，可改） */
  { id: 'io8',      label: '24V 开关量 8 芯', entries: [
    { name: '+24V', color: 'BN' }, { name: '0V', color: 'BU' }, { name: 'DI1', color: 'WH' },
    { name: 'DI2', color: 'WH' }, { name: 'DI3', color: 'WH' }, { name: 'DO1', color: 'YE' },
    { name: 'DO2', color: 'YE' }, { name: 'PE', color: 'YEGN' } ] },
  /* 网线 T568A / T568B（TIA/EIA-568）：两者只把橙、绿两对互换，蓝、棕两对位置相同。
     功能名同时给出 1000BASE-T 的 BI_D* 与 10/100BASE-TX 的 TX/RX（后两对在 10/100 下不用）。
     颜色名用「白底彩条」写法：白/橙、橙、白/绿、蓝、白/蓝、绿、白/棕、棕。 */
  { id: 't568b',    label: '网线 T568B（1000BASE-T）', entries: [
    { name: 'BI_DA+ (TX+)', color: 'OGW' }, { name: 'BI_DA- (TX-)', color: 'OG' },
    { name: 'BI_DB+ (RX+)', color: 'GNW' }, { name: 'BI_DC+', color: 'BU' },
    { name: 'BI_DC-', color: 'BUW' }, { name: 'BI_DB- (RX-)', color: 'GN' },
    { name: 'BI_DD+', color: 'BNW' }, { name: 'BI_DD-', color: 'BN' } ] },
  { id: 't568a',    label: '网线 T568A（1000BASE-T）', entries: [
    { name: 'BI_DA+ (TX+)', color: 'GNW' }, { name: 'BI_DA- (TX-)', color: 'GN' },
    { name: 'BI_DB+ (RX+)', color: 'OGW' }, { name: 'BI_DC+', color: 'BU' },
    { name: 'BI_DC-', color: 'BUW' }, { name: 'BI_DB- (RX-)', color: 'OG' },
    { name: 'BI_DD+', color: 'BNW' }, { name: 'BI_DD-', color: 'BN' } ] }
];

/* ---------------- 纯函数：布局与工具 ---------------- */

/* 圆形连接器针位：rings 为自外环到内环的每环针数（如 [5] 单环、[5,1] 外环 5 针 + 中心针、
   [8,4] 外环 8 针 + 内环 4 针）。每环首针在正上方，dir=1 顺时针 / -1 逆时针，
   编号自外环起逐环连续。内环半径按 ratio 逐层收缩；只有 1 针的环落在圆心（中心针）。 */
function computeCirclePins(rings, outerR, dir, ratio) {
  var d = dir === -1 ? -1 : 1;
  var k = (ratio > 0 && ratio < 1) ? ratio : 0.45;
  var pins = [];
  var no = 1;
  for (var ri = 0; ri < rings.length; ri++) {
    var cnt = rings[ri];
    if (!(cnt > 0)) continue;
    var r = cnt === 1 ? 0 : outerR * Math.pow(k, ri);
    for (var i = 0; i < cnt; i++) {
      var a = -Math.PI / 2 + d * (i * 2 * Math.PI / cnt);
      pins.push({ no: no++, x: Math.cos(a) * r, y: Math.sin(a) * r, center: cnt === 1, ring: ri, r: r });
    }
  }
  return pins;
}

/* 把总芯数按排布方式展开成环数组：
   '' = 按目录规律（gxRings）；flat = 单环平铺；center = 外环 + 中心针；double = 外环 8 + 其余入内环 */
function circleRings(n, mode) {
  if (n <= 1) return [1];
  if (mode === 'flat') return [n];
  if (mode === 'center') return [n - 1, 1];
  if (mode === 'double') return n > 8 ? [8, n - 8] : [n];
  return gxRings(n);
}

var RING_MODES = [
  { id: '', label: '按目录（默认）' },
  { id: 'flat', label: '单环平铺' },
  { id: 'center', label: '外环 + 中心针' },
  { id: 'double', label: '双环（外环 8 针 + 内环）' }
];

/* 环数组的中文描述，如 [8,4] → 「外 8 + 内 4」，[5,1] → 「环 5 + 中心针」 */
function ringsDesc(rings) {
  var r = rings || [];
  if (r.length === 1) return r[0] === 1 ? '中心针' : '单环 ' + r[0] + ' 针';
  var last = r[r.length - 1];
  var head = r.slice(0, r.length - 1);
  var s = '环 ' + head.join(' + ');
  return s + (last === 1 ? ' + 中心针' : ' + 内 ' + last);
}

/* 编辑器规格说明：圆形给出目录核实的电气/机械参数与排布，D-Sub 给出规范型号名与行分布 */
function specLine(spec) {
  if (spec.kind === 'db') {
    var head = '';
    for (var i = 0; i < DB_LIB.length; i++) {
      if (DB_LIB[i].id === spec.title) {
        head = DB_LIB[i].canon + (DB_LIB[i].aka ? ' · 俗称 ' + DB_LIB[i].aka : '') + ' · ';
        break;
      }
    }
    return head + '行分布 ' + spec.rows.join(' + ') + '（上→下，每行自左向右连续编号）';
  }
  if (spec.kind === 'rj45') {
    return '8P8C（8 位 8 触点，IEC 60603-7）· 正面看（卡扣朝下）网口 1 号在左、水晶头 1 号在右，对插 n↔n · ' +
      '端接面：水晶头 IDC 压线槽（压接钳刺破绝缘）/ 模块 110 打线，均免焊、不剥芯线 · ' +
      'T568A / T568B 线序可用「功能预设」一键填入 · 10/100BASE-TX 只用 1/2、3/6 两对';
  }
  var s = '排布 ' + ringsDesc(spec.rings);
  if (spec.ringMode && spec.catalog.join(',') !== spec.rings.join(',')) {
    s += '（目录为 ' + ringsDesc(spec.catalog) + '）';
  }
  if (spec.amp) s += ' · ' + spec.amp + 'A / ' + spec.volt + 'V · 接触件 Ø' + spec.contact + 'mm';
  if (spec.thread) s += ' · 耦合螺母 ' + spec.thread + ' · 面板开孔 ' + spec.panel;
  if (spec.note) s += ' · ' + spec.note;
  return s;
}

/* D-Sub 针位：公头针孔面（基准）每行从左到右连续编号（上行 1..k，下行接着左起）。
   母头针孔面 / 公头焊接面的镜像由 mirrorPins 处理，不在此函数内。 */
function computeDBPins(rows, pitch, rowGap) {
  var pins = [];
  var no = 1;
  var nr = rows.length;
  rows.forEach(function (cnt, ri) {
    var y = (ri - (nr - 1) / 2) * rowGap;
    for (var ci = 0; ci < cnt; ci++) {
      pins.push({ no: no + ci, x: (ci - (cnt - 1) / 2) * pitch, y: y, row: ri });
    }
    no += cnt;
  });
  return pins;
}

/* 矩形网格针位：从左到右、从上到下 */
function computeRectPins(cols, rowsN, pitch) {
  var pins = [];
  var no = 1;
  for (var r = 0; r < rowsN; r++) {
    for (var c = 0; c < cols; c++) {
      pins.push({ no: no++, x: (c - (cols - 1) / 2) * pitch, y: (r - (rowsN - 1) / 2) * pitch });
    }
  }
  return pins;
}

/* RJ45（8P8C）针位：8 个触点一排。基准是「公头配合面」——正面看（卡扣朝下）水晶头 1 号在右，
   故从左到右编号 8→1；母座配合面镜像后 1 号在左，与网口实物一致。
   压线看的金手指面 / 网口背面是各自的镜像视图，1 号在左。 */
function computeRJ45Pins(pitch) {
  var pins = [];
  for (var i = 0; i < 8; i++) {
    pins.push({ no: 8 - i, x: (i - 3.5) * pitch, y: 0 });
  }
  return pins;
}

/* 线色 → 线对。返回 { pair: 对定义, part: 'tip'|'ring' }，认不出返回 null。 */
function rj45PairOf(code) {
  for (var i = 0; i < RJ45_PAIRS.length; i++) {
    var p = RJ45_PAIRS[i];
    if (code === p.tip) return { pair: p, part: 'tip' };
    if (code === p.ring) return { pair: p, part: 'ring' };
  }
  return null;
}

/* 表格/编辑器里的线对标签，如「P2 橙对·白」（白=tip，实=ring） */
function rj45PairText(pins, no) {
  var p = (pins || [])[no - 1];
  var m = p && rj45PairOf(p.color);
  return m ? ('P' + m.pair.no + ' ' + m.pair.name + '·' + (m.part === 'tip' ? '白' : '实')) : '—';
}

/* 判定整条线序是否为 T568B / T568A；'' 表示未排满或自定义 */
function rj45Std(pins) {
  var arr = (pins || []).slice(0, 8).map(function (p) { return p.color || ''; });
  if (arr.length !== 8) return '';
  var s = arr.join(',');
  if (s === RJ45_ORDER.B.join(',')) return 'B';
  if (s === RJ45_ORDER.A.join(',')) return 'A';
  return '';
}

function rj45StdText(pins) {
  var s = rj45Std(pins);
  if (s) return 'T568' + s;
  var filled = (pins || []).filter(function (p) { return p.color; }).length;
  return filled ? '自定义线序' : '未排线';
}

/* 触点 1→8 的线色名，如「橙白·橙·绿白·蓝·蓝白·绿·棕白·棕」 */
function rj45OrderText(pins) {
  return (pins || []).slice(0, 8).map(function (p) {
    var c = COLOR_MAP[p.color];
    return c ? c.name : '—';
  }).join('·');
}

/* 线对检查：每对必须成对出现在允许的触点上（蓝 4/5、棕 7/8、橙绿 1/2 或 3/6）。
   返回 [{ pair, name, pins, msg }]；只检查已填颜色的触点，缺色交给 audit 的 no_color。 */
function rj45PairIssues(pins) {
  var map = {}, out = [];
  RJ45_PAIRS.forEach(function (p) { map[p.no] = []; });
  (pins || []).forEach(function (p, i) {
    var m = rj45PairOf(p.color);
    if (m) map[m.pair.no].push(i + 1);
  });
  RJ45_PAIRS.forEach(function (def) {
    var got = map[def.no];
    if (!got.length) return;
    var legal = RJ45_PAIR_SLOTS[def.no] || [];
    var ok = got.length === 2 && legal.some(function (slot) {
      return (slot[0] === got[0] && slot[1] === got[1]) || (slot[0] === got[1] && slot[1] === got[0]);
    });
    if (ok) return;
    var where = got.join(' / ');
    var why = got.length > 2 ? ('同色出现 ' + got.length + ' 次') : (got.length === 1 ? '只出现 1 芯' : '不在同一对触点');
    out.push({
      pair: def.no, name: def.name, pins: got.slice(),
      msg: def.name + '（' + where + ' 号）：' + why +
        '；应成对压在 ' + legal.map(function (s) { return s.join('/'); }).join(' 或 ') + ' 上'
    });
  });
  return out;
}

/* RJ45 可用的 8 种线色（顺序 = T568B 的触点顺序），用于颜色下拉置顶与粘贴识别提示 */
var RJ45_COLOR_CODES = ['OGW', 'OG', 'GNW', 'BU', 'BUW', 'GN', 'BNW', 'BN'];

/* 一键套用 T568 线序：只覆盖 8 个触点的线色（功能名 / 备注保留原样），返回套用的色序。
   线序由线色决定，功能名怎么叫不影响压接结果，所以这里不碰名称。 */
function applyRJ45OrderColors(pins, std) {
  var order = RJ45_ORDER[std === 'A' ? 'A' : 'B'];
  (pins || []).slice(0, 8).forEach(function (p, i) { p.color = order[i]; });
  return order.slice();
}

/* 中日韩字符按全角估算文本宽度 */
function estTextWidth(str, size) {
  var w = 0;
  var s = String(str == null ? '' : str);
  for (var i = 0; i < s.length; i++) {
    w += (s.charCodeAt(i) > 0x2E80) ? size : size * 0.58;
  }
  return w;
}

/* 相对亮度（0~1），用于决定针脚上的数字用黑字还是白字 */
function luminance(hex) {
  var h = String(hex || '').replace('#', '');
  if (h.length !== 6) return 1;
  var r = parseInt(h.substr(0, 2), 16) / 255;
  var g = parseInt(h.substr(2, 2), 16) / 255;
  var b = parseInt(h.substr(4, 2), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* 按功能名关键词智能匹配线色代号 */
function smartColorCode(name) {
  var s = String(name || '').toUpperCase();
  if (!s) return null;
  if (/PE|保护地|接地|EARTH/.test(s)) return 'YEGN';
  if (/屏蔽|SHLD|SHIELD/.test(s)) return 'GY';
  if (/24V|\+24|VCC/.test(s)) return 'BN';
  if (/\+5V|5V/.test(s)) return 'RD';
  if (/GND|0V|COM|V-/.test(s)) return 'BU';
  if (/TXD|发送/.test(s)) return 'WH';
  if (/RXD|接收/.test(s)) return 'CY';
  if (/CAN_H/.test(s)) return 'GN';
  if (/CAN_L/.test(s)) return 'YE';
  var m = s.match(/^\s*([UVWABCZ])\s*(相|路|\+|\-)?/);
  if (m) {
    var map = { U: 'BN', V: 'BK', W: 'GY', A: 'OG', B: 'YE', C: 'GN', Z: 'PU' };
    return map[m[1]] || null;
  }
  return null;
}

/* 按字符数截断（表格单元格防溢出） */
function truncate(str, maxChars) {
  var s = String(str == null ? '' : str);
  return s.length > maxChars ? s.slice(0, maxChars - 1) + '…' : s;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* 视图性别集合：'both' 时公母对照（两个视图），否则仅单性别视图 */
function viewGenders(mode) {
  return (mode === 'male' || mode === 'female') ? [mode] : ['male', 'female'];
}

/* 性别 / 范围文字标签（网口 / 水晶头用「水晶头 / 网口·模块」） */
function genderTag(g, kind) {
  if (kind === 'rj45') return g === 'female' ? '网口·模块(母)' : '水晶头(公)';
  return g === 'female' ? '孔座(母)' : '针头(公)';
}
function genderShort(g, kind) {
  if (kind === 'rj45') return g === 'female' ? '网口' : '水晶头';
  return g === 'female' ? '母座' : '公头';
}
function modeTag(mode) { return mode === 'male' ? '仅公头' : (mode === 'female' ? '仅母座' : '公母一起'); }

/* 观察面：front=针孔面（配合面） / solder=焊接面（背面接线面）
   网口 / 水晶头没有「针孔」也没有焊接：端接面画的是 IDC 压线槽 / 110 打线端子 */
function faceTag(f, kind) {
  return f === 'solder' ? '接线面' : '插合面';
}

/* 某性别按面模式要渲染的面列表：'front' | 'solder' | 'both'(双面) */
function facesFor(gender, faceMode) {
  if (faceMode === 'solder') return ['solder'];
  if (faceMode === 'both') return ['front', 'solder'];
  return ['front'];
}

/* 是否需要相对「公头针孔面」做水平镜像：
   母头针孔面镜像一次；公头焊接面镜像一次；母头焊接面镜像两次回到同位置。
   femaleMirror=false（母座同向编号）时母头针孔面不镜像，焊接面仍镜像。 */
function needMirror(gender, face, femaleMirror) {
  var m = (gender === 'female') !== (face === 'solder');
  if (gender === 'female' && femaleMirror === false) m = (face === 'solder');
  return m;
}

/* 针位水平镜像（编号跟随位置，保证 公n ↔ 母n 对接对应） */
function mirrorPins(pins) {
  return (pins || []).map(function (p) {
    var q = { no: p.no, x: -p.x, y: p.y };
    if (p.row !== undefined) q.row = p.row;
    if (p.ring !== undefined) q.ring = p.ring;
    if (p.r !== undefined) q.r = p.r;
    if (p.center !== undefined) q.center = p.center;
    return q;
  });
}

/* 未定义针脚过滤：showUndef=false 时仅保留已填功能名的针脚 */
function visiblePins(pins, showUndef) {
  var arr = pins || [];
  return showUndef === false ? arr.filter(function (p) { return p.name; }) : arr.slice();
}

/* 左栏连接器列表筛选：关键词按空格分词，逐词「与」匹配位号 / 型号 / 性别 / 描述 */
function connFilterTerms(q) {
  return String(q == null ? '' : q).toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
}
function connMatches(c, terms) {
  var hay = [
    c.label, c.model, resolveSpec(c).title, modelAliasText(c.model), c.desc,
    c.gender === 'male' ? '针头 公 male' : '孔座 母 female'
  ].join(' ').toLowerCase();
  return (terms || []).every(function (t) { return hay.indexOf(t) >= 0; });
}
function visibleConns(list, q) {
  var arr = list || [], terms = connFilterTerms(q);
  if (!terms.length) return arr.slice();
  return arr.filter(function (c) { return connMatches(c, terms); });
}

/* 针脚表搜索：空格分词、同时满足；命中功能 / 线号 / 备注 / 颜色代号与色名 / 针号 */
function pinSearchTerms(q) {
  return connFilterTerms(q);
}
function pinMatches(p, terms) {
  if (!terms || !terms.length) return true;
  var c = COLOR_MAP[p.color];
  var pm = rj45PairOf(p.color);
  var hay = ((p.no || '') + ' ' + (p.name || '') + ' ' + (p.wire || '') + ' ' + (p.note || '') + ' ' +
    (p.color || '') + ' ' + (c ? c.name : '') +
    (pm ? ' p' + pm.pair.no + ' ' + pm.pair.name : '')).toLowerCase();
  return terms.every(function (t) { return hay.indexOf(t) >= 0; });
}

/* 导出版式 */
var EXPORT_STYLES = [
  { id: 'full',   label: '完整版',   desc: '视图 + 接线表 + 颜色图例 + 标题栏' },
  { id: 'simple', label: '简洁版',   desc: '视图 + 精简接线表（针脚/功能/线号）' },
  { id: 'view',   label: '仅视图',   desc: '只画连接器视图与编号' },
  { id: 'table',  label: '仅接线表', desc: '只画针脚接线表' },
  { id: 'mini',   label: '迷你版',   desc: '小尺寸视图 + 紧凑表，便于贴图' }
];
function styleTag(style) {
  for (var i = 0; i < EXPORT_STYLES.length; i++) if (EXPORT_STYLES[i].id === style) return EXPORT_STYLES[i].label;
  return '完整版';
}

/* 接线表列定义（按版式裁剪）。网线没有逐根线号，改用「线对」列。 */
function tableCols(style, kind) {
  if (kind === 'rj45') {
    if (style === 'simple') return [
      { t: '触点', w: 56 }, { t: '功能', w: 190, f: 'name', mx: 16 }, { t: '线色', w: 104, f: 'color' }
    ];
    if (style === 'mini') return [
      { t: '触点', w: 44 }, { t: '功能', w: 150, f: 'name', mx: 14 }, { t: '线色', w: 96, f: 'color' }
    ];
    return [
      { t: '触点', w: 58 }, { t: '功能', w: 190, f: 'name', mx: 14 }, { t: '线色', w: 96, f: 'color' },
      { t: '线对', w: 78, f: 'pair' }, { t: '备注', w: 166, f: 'note', mx: 12 }
    ];
  }
  if (style === 'simple') return [
    { t: '针脚', w: 56 }, { t: '功能', w: 190, f: 'name', mx: 16 }, { t: '线号', w: 86, f: 'wire', mx: 10 }
  ];
  if (style === 'mini') return [
    { t: '针脚', w: 44 }, { t: '功能', w: 156, f: 'name', mx: 14 }, { t: '线号', w: 68, f: 'wire', mx: 8 }
  ];
  return [
    { t: '针脚', w: 58 }, { t: '功能', w: 200, f: 'name', mx: 14 }, { t: '颜色', w: 100, f: 'color' },
    { t: '线号', w: 82, f: 'wire', mx: 8 }, { t: '备注', w: 176, f: 'note', mx: 12 }
  ];
}
function tableRowH(style) { return style === 'simple' ? 22 : (style === 'mini' ? 18 : 27); }

/* 导出文件名：按导出范围与版式追加后缀 */
function exportFileName(base, mode, ext, style) {
  var suffix = mode === 'male' ? '_仅公头' : (mode === 'female' ? '_仅母座' : '');
  if (style && style !== 'full') suffix += '_' + styleTag(style);
  return sanitizeName(base + suffix) + ext;
}

/* 自定义功能库归一化（加载 / 导入时过滤脏数据） */
function normalizeCustomFunctions(list) {
  if (!Array.isArray(list)) return [];
  var out = [];
  list.forEach(function (f) {
    if (!f || !f.name) return;
    out.push({
      id: f.id || uid('f'),
      name: String(f.name).slice(0, 40),
      color: COLOR_MAP[f.color] ? f.color : '',
      note: String(f.note || '').slice(0, 60)
    });
  });
  return out;
}

/* 面选择归一化：front=针孔面 / solder=焊接面 / both=双面 */
function normalizeViewFaces(v) {
  var d = { male: 'front', female: 'front' };
  if (!v || typeof v !== 'object') return d;
  ['male', 'female'].forEach(function (g) {
    var f = v[g];
    d[g] = (f === 'solder' || f === 'both') ? f : 'front';
  });
  return d;
}

/* 自定义预设归一化 */
function normalizeCustomPresets(list) {
  if (!Array.isArray(list)) return [];
  var out = [];
  list.forEach(function (p) {
    if (!p || !Array.isArray(p.entries)) return;
    var entries = [];
    p.entries.forEach(function (e) {
      if (e && e.name) entries.push({ name: String(e.name).slice(0, 40), color: COLOR_MAP[e.color] ? e.color : '' });
    });
    if (entries.length) out.push({ id: p.id || uid('p'), label: String(p.label || '自定义预设').slice(0, 40), entries: entries });
  });
  return out;
}

/* 颜色加透明度：#RRGGBB + alpha(0~1) → rgba(...)（非法输入退回原色） */
function withAlpha(hex, a) {
  var h = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return hex;
  var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp(a, 0, 1) + ')';
}

/* 应用功能预设到针脚数组（纯函数，返回新数组）：
   namesOnly=true 时只填名称、不动颜色；color 非空才覆盖 */
function applyPinPreset(preset, pins, namesOnly) {
  var entries = (preset && preset.entries) || [];
  return (pins || []).map(function (p, i) {
    var e = entries[i];
    if (!e) return p;
    var q = { no: p.no, name: p.name, color: p.color, wire: p.wire, note: p.note };
    if (e.name) q.name = e.name;
    if (!namesOnly && e.color) q.color = e.color;
    return q;
  });
}

/* 同步到对端：按针号 n↔n 把 功能 / 颜色 / 线号 覆盖过去；
   备注不算「定义」，可能写的是端内特有信息（焊盘大小、线长），保持对端原样。
   两端芯数不同时只同步前 min 针，由调用方提示。 */
function syncPinsTo(srcPins, dstPins) {
  var src = srcPins || [], dst = dstPins || [];
  var n = Math.min(src.length, dst.length), changed = 0;
  for (var i = 0; i < n; i++) {
    var s = src[i], d = dst[i];
    if (d.name === s.name && d.color === s.color && d.wire === s.wire) continue;
    d.name = s.name;
    d.color = s.color;
    d.wire = s.wire;
    changed++;
  }
  return { pins: n, changed: changed };
}

/* 由起始线号生成第 idx 个线号：拆分尾部数字并保持原位数（W101→W102；L1→L2；XW-01→XW-02） */
function genWireNos(startNo, count) {
  var s = String(startNo == null ? '' : startNo).trim();
  if (!s) return [];
  var m = s.match(/^(.*?)(\d+)$/);
  var out = [];
  for (var i = 0; i < count; i++) {
    if (m) {
      var prefix = m[1], digits = m[2], num = parseInt(digits, 10) + i;
      var padded = String(num);
      while (padded.length < digits.length) padded = '0' + padded;
      out.push(prefix + padded);
    } else {
      out.push(s + (i + 1));
    }
  }
  return out;
}

/* CSV 单元格转义：含逗号/引号/换行时加双引号并双写内部引号 */
function csvCell(v) {
  var s = String(v == null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* 针脚定义导出为 CSV 文本（带 BOM 与 CRLF，Excel 可直接打开）；showUndef=false 时跳过未定义针脚
   列表中存在可用的对接关系时，追加「对接位号 / 对端功能 / 对端线号 / 判定」四列 */
function pinsToCSV(conns, showUndef) {
  var list = conns || [];
  var mateOf = list.map(function (c) { return mateOfConn(list, c); });
  var hasMate = mateOf.some(Boolean);
  var head = ['连接器', '型号', '针脚', '功能', '颜色', '线号', '备注'];
  if (hasMate) head = head.concat(['对接位号', '对端功能', '对端线号', '判定']);
  var lines = [head.join(',')];
  list.forEach(function (conn, ci) {
    var spec = resolveSpec(conn);
    var mate = mateOf[ci];
    var rows = mate ? mateRows(conn, mate) : null;
    (conn.pins || []).forEach(function (p, i) {
      if (showUndef === false && !p.name) return;
      var c = COLOR_MAP[p.color];
      var cells = [conn.label, spec.title, p.no, p.name,
        c ? (c.name + ' ' + c.code) : '', p.wire, p.note];
      if (hasMate) {
        var r = rows ? rows[i] : null;
        cells.push(mate ? mate.label : '', r ? r.bName : '',
          r ? r.bWire : '', r ? r.judge : '');
      }
      lines.push(cells.map(csvCell).join(','));
    });
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/* ---------------- 对接关系与配置校验（纯函数） ----------------
 * 依据本工具已核实的编号规范：公 n 与 母 n 对接时物理位置一一对应，
 * 因此对接对照一律按针号 n↔n 逐针比较两端的功能名 / 线号 / 线色。
 * conn.mateId 为空表示未指定对接对象；对接关系按双向处理（A 指向 B 即 A-B 成对）。 */
function normKey(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

function findConn(conns, id) {
  var list = conns || [];
  if (!id) return null;
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

/* a、b 是否互为对接对象（双向判定，不含自身） */
function areMated(a, b) {
  if (!a || !b || a.id === b.id) return false;
  return a.mateId === b.id || b.mateId === a.id;
}

/* 取某一端的对端连接器：本端指向别人、或别人指向本端，都算已指定对接（与 areMated 同口径） */
function mateOfConn(conns, conn) {
  var list = conns || [];
  if (!conn) return null;
  var direct = conn.mateId === conn.id ? null : findConn(list, conn.mateId);
  if (direct) return direct;
  for (var i = 0; i < list.length; i++) {
    if (list[i] !== conn && list[i].mateId === conn.id) return list[i];
  }
  return null;
}

/* 去重后的对接对列表：一对只出现一次，A 端取列表中靠前者 */
function matedPairs(conns) {
  var list = conns || [], seen = {}, out = [];
  list.forEach(function (a) {
    var b = findConn(list, a.mateId);
    if (!b) return;
    var key = [a.id, b.id].sort().join('|');
    if (seen[key]) return;
    seen[key] = 1;
    out.push({ a: a, b: b });
  });
  return out;
}

/* 逐针对照行（n↔n）：diff 只在两端都有值且不同时为 true；half 表示仅一端有定义 */
function mateRows(a, b) {
  var rows = [];
  if (!a || !b) return rows;
  var pa = a.pins || [], pb = b.pins || [];
  var n = Math.max(pa.length, pb.length);
  for (var i = 0; i < n; i++) {
    var x = pa[i] || {}, y = pb[i] || {};
    var r = {
      no: i + 1,
      aName: x.name || '', bName: y.name || '',
      aWire: x.wire || '', bWire: y.wire || '',
      aColor: x.color || '', bColor: y.color || '',
      missing: !(pa[i] && pb[i]),
      nameDiff: !!(x.name && y.name) && normKey(x.name) !== normKey(y.name),
      wireDiff: !!(x.wire && y.wire) && normKey(x.wire) !== normKey(y.wire),
      colorDiff: !!(x.color && y.color) && normKey(x.color) !== normKey(y.color),
      half: (!!x.name !== !!y.name) || (!!x.wire !== !!y.wire),
      empty: !(x.name || y.name || x.wire || y.wire)
    };
    r.judge = mateRowJudge(r);
    rows.push(r);
  }
  return rows;
}

/* 判定文案：两端全空 → ''（不计入异常）；无差异 → '一致'；否则列出差异项 */
function mateRowJudge(r) {
  if (r.empty) return '';
  var probs = [];
  if (r.nameDiff) probs.push('功能名不一致');
  if (r.wireDiff) probs.push('线号不一致');
  if (r.colorDiff) probs.push('线色不一致');
  if (r.half && !probs.length) probs.push('仅一端有定义');
  else if (r.half) probs.push('一端为空');
  if (r.missing) probs.push('对端无此针');
  return probs.length ? probs.join('、') : '一致';
}

/* 同一线号的所有出现，按「对接对的同号针脚」归并成回路（union-find）。
   返回 [{ key, wire, occ:[{connId,label,no,idx}], circuits:[[occ],...] }] */
function wireCircuits(conns) {
  var list = conns || [], groups = {};
  list.forEach(function (c) {
    (c.pins || []).forEach(function (p, i) {
      var k = normKey(p.wire);
      if (!k) return;
      (groups[k] = groups[k] || []).push({
        connId: c.id, label: c.label, no: p.no, idx: i,
        wire: String(p.wire).trim()
      });
    });
  });
  return Object.keys(groups).map(function (k) {
    var occ = groups[k];
    var parent = occ.map(function (_, i) { return i; });
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (var i = 0; i < occ.length; i++) {
      for (var j = i + 1; j < occ.length; j++) {
        if (occ[i].connId === occ[j].connId || occ[i].no !== occ[j].no) continue;
        var a = findConn(list, occ[i].connId), b = findConn(list, occ[j].connId);
        if (areMated(a, b)) { parent[find(i)] = find(j); }
      }
    }
    var buckets = {};
    occ.forEach(function (o, i) {
      var root = find(i);
      (buckets[root] = buckets[root] || []).push(o);
    });
    return { key: k, wire: occ[0].wire, occ: occ, circuits: Object.keys(buckets).map(function (r) { return buckets[r]; }) };
  });
}

/* 冲突线号集合（同一线号落在多条回路上）：key → true，供定义表红色标记 */
function dupWireKeys(conns) {
  var set = {};
  wireCircuits(conns).forEach(function (g) { if (g.circuits.length > 1) set[g.key] = true; });
  return set;
}

function pinListText(nos) {
  var arr = nos || [];
  return arr.slice(0, 10).join('、') + (arr.length > 10 ? '…（共 ' + arr.length + ' 针）' : '');
}

/* 自然排序键：数字段左补零，使 W2 < W10、X2 < X10（线号与位号通用） */
function natKey(s) {
  return String(s == null ? '' : s).toUpperCase().replace(/\d+/g, function (d) {
    var t = d; while (t.length < 12) t = '0' + t; return t;
  });
}

/* 回路清单：把 wireCircuits 的结果摊平成「一根导线一行」，两端按位号自然序排列。
   对接两端的同号针脚已被 wireCircuits 归并，所以 X1-3 与 X4-3 是同一根线的两头。 */
function circuitRows(conns) {
  var list = conns || [], rows = [];
  wireCircuits(list).forEach(function (g) {
    g.circuits.forEach(function (cc) {
      var ends = cc.slice().sort(function (p, q) {
        var k1 = natKey(p.label), k2 = natKey(q.label);
        return k1 < k2 ? -1 : (k1 > k2 ? 1 : p.no - q.no);
      }).map(function (o) {
        var c = findConn(list, o.connId) || {};
        var p = (c.pins || [])[o.idx] || {};
        var col = COLOR_MAP[p.color];
        return {
          connId: o.connId, label: o.label, no: o.no,
          name: p.name || '', color: col ? (col.name + ' ' + col.code) : ''
        };
      });
      var a = ends[0], b = ends[1];
      var judge;
      if (ends.length === 1) judge = '仅一端（未接到对端）';
      else if (ends.length > 2) judge = ends.length + ' 端（请确认是否并线）';
      else {
        var r = (mateRows(findConn(list, a.connId), findConn(list, b.connId))[a.no - 1] || {});
        judge = r.judge === '一致' ? '通路正常' : (r.judge || '两端均未定义');
      }
      rows.push({
        wire: g.wire, ends: ends, judge: judge,
        extra: ends.slice(2).map(function (e) { return e.label + '-' + e.no; }).join('、')
      });
    });
  });
  return rows.sort(function (x, y) {
    var kx = natKey(x.wire), ky = natKey(y.wire);
    if (kx !== ky) return kx < ky ? -1 : 1;
    var lx = natKey(x.ends[0].label), ly = natKey(y.ends[0].label);
    if (lx !== ly) return lx < ly ? -1 : 1;
    return x.ends[0].no - y.ends[0].no;
  });
}

/* 回路清单 CSV（施工配线用）：线号 / 端数 / 两端位号-针号 / 功能 / 线色 / 判定 */
function circuitsToCSV(conns) {
  var lines = ['线号,端数,起点,起点功能,起点线色,终点,终点功能,终点线色,其它端,判定'];
  circuitRows(conns).forEach(function (r) {
    var a = r.ends[0] || {}, b = r.ends[1] || {};
    lines.push([r.wire, r.ends.length,
      a.label + '-' + a.no, a.name, a.color,
      b.no ? b.label + '-' + b.no : '', b.name, b.color,
      r.extra, r.judge].map(csvCell).join(','));
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/* 线号字符合规检查：返回 '' 表示没问题，否则给出简短原因（供校验面板显示）。
   空白线号不在这里报（由「未填线号」负责）。只禁用会打乱表格或像分隔符的字符，
   +X1、X1:5、-X1、接地线 这类现场写法都算合法。 */
function wireBadChars(w) {
  var s = String(w == null ? '' : w);
  if (!s.trim()) return '';
  if (/^\s|\s$/.test(s)) return '首尾有空格';
  if (/\s/.test(s)) return '中间有空格';
  if (/[,;"'`\\|<>[\]{}?]/.test(s)) return '含逗号引号等分隔符';
  return '';
}

/* 全量配置校验：返回按 错误 → 提示 → 说明 排序的问题清单，
   每条 { level, kind, title, detail, connId, pinIdx }，connId/pinIdx 供点击跳转 */
function auditIssues(conns) {
  var list = conns || [], out = [];
  function push(level, kind, title, detail, connId, pinIdx) {
    out.push({
      level: level, kind: kind, title: title, detail: detail || '',
      connId: connId || null, pinIdx: (pinIdx == null ? null : pinIdx)
    });
  }
  /* 1. 位号 */
  var byLabel = {};
  list.forEach(function (c) {
    var k = normKey(c.label);
    if (!k) { push('warn', 'label_empty', '存在位号为空的连接器', '位号会出现在图纸与导出文件名中，请填写（如 X1）', c.id, null); return; }
    if (byLabel[k]) push('error', 'label_dup', '位号重复：' + c.label, '位号重复时图纸与接线表无法区分两端', c.id, null);
    else byLabel[k] = true;
  });
  /* 2. 对接指向 */
  list.forEach(function (c) {
    if (!c.mateId) return;
    if (c.mateId === c.id) { push('error', 'mate_self', c.label + '：对接对象是自己', '请在连接器设置中改选另一端', c.id, null); return; }
    if (!findConn(list, c.mateId)) {
      push('error', 'mate_gone', c.label + '：对接对象不存在', '原指向的连接器已被删除，请重新选择对接对象', c.id, null);
    }
  });
  /* 3. 对接对逐针对照 */
  var inbound = {};
  list.forEach(function (c) {
    var b = findConn(list, c.mateId);
    if (b) (inbound[b.id] = inbound[b.id] || []).push(c.label || '(空位号)');
  });
  Object.keys(inbound).forEach(function (id) {
    if (inbound[id].length < 2) return;
    var t = findConn(list, id);
    push('warn', 'mate_multi', (t.label || '(空位号)') + '：被 ' + inbound[id].length + ' 端同时指向为对接对象',
      inbound[id].join(' / ') + '：一个连接器只能插在一个对偶上', id, null);
  });
  /* 3b. 孤立连接器：既不指向有效的另一端，也没有人指向它。汇总为一条，免得十几个独立
         连接器时校验面板被同一件事刷满屏 */
  var orphans = list.filter(function (c) {
    if (c.mateId && c.mateId !== c.id && findConn(list, c.mateId)) return false;
    return !inbound[c.id];
  });
  if (orphans.length) {
    push('info', 'mate_none', orphans.length + ' 个连接器尚未指定对接对象：' +
      orphans.slice(0, 6).map(function (c) { return c.label || '(空位号)'; }).join('、') +
      (orphans.length > 6 ? '…（共 ' + orphans.length + ' 个）' : ''),
      '在连接器设置的「对接对象」里选中另一端，才能生成逐针对照表与通路判定；这些连接器的导线在回路清单里只会显示为「仅一端」',
      orphans[0].id, null);
  }
  /* 4. 对接对逐针 */
  matedPairs(list).forEach(function (pr) {
    var a = pr.a, b = pr.b, nm = a.label + ' ↔ ' + b.label;
    if (a.gender === b.gender) {
      push('warn', 'mate_gender', nm + '：两端同为' + genderShort(a.gender, a.kind),
        a.kind === 'rj45' ? '网线两端一般是一端水晶头（公）插进另一端网口（母），同为公/母通常接不上'
          : '对接一般为针头（公）配孔座（母），同性别通常装不下', a.id, null);
    }
    if (a.model !== b.model && a.model !== 'CUSTOM' && b.model !== 'CUSTOM') {
      push('warn', 'mate_model', nm + '：型号不同（' + a.model + ' / ' + b.model + '）',
        '对接两端应为同一配对型号，壳体尺寸、耦合螺纹与键位可能装不上', a.id, null);
    }
    var rows = mateRows(a, b);
    if ((a.pins || []).length !== (b.pins || []).length) {
      push('error', 'mate_count', nm + '：芯数不同（' + (a.pins || []).length + ' 芯 / ' + (b.pins || []).length + ' 芯）',
        '按 公n↔母n 对照时多出的针脚没有对应端', a.id, null);
    }
    var hard = [], soft = [];
    rows.forEach(function (r) {
      if (!r.judge || r.judge === '一致') return;
      if (r.half && !r.nameDiff && !r.wireDiff && !r.colorDiff && !r.missing) soft.push(r.no);
      else hard.push(r.no);
    });
    if (hard.length) {
      push('warn', 'mate_mismatch', nm + '：' + hard.length + ' 针两端不一致',
        '针号 ' + pinListText(hard) + '，如 ' + a.label + '-' + hard[0] + '「' + rows[hard[0] - 1].aName +
        '」对 ' + b.label + '-' + hard[0] + '「' + rows[hard[0] - 1].bName + '」（' + rows[hard[0] - 1].judge + '）',
        a.id, hard[0] - 1);
    }
    if (soft.length) {
      push('warn', 'mate_half', nm + '：' + soft.length + ' 针只有一端有定义',
        '针号 ' + pinListText(soft) + '：对端功能名与线号均为空，可能是漏配或该针空置', a.id, soft[0] - 1);
    }
  });
  /* 5. 线号跨回路重复 */
  wireCircuits(list).forEach(function (g) {
    if (g.circuits.length < 2) return;
    var desc = g.circuits.map(function (cc) {
      return cc.map(function (o) { return o.label + '-' + o.no; }).join('+');
    }).join(' / ');
    push('error', 'wire_dup', '线号 ' + g.wire + ' 同时用于 ' + g.circuits.length + ' 条回路',
      desc + '：同一线号应只代表一根导线（对接两端同号针视为同一回路，不算重复）',
      g.circuits[0][0].connId, g.circuits[0][0].idx);
  });
  /* 5b. 线号格式（空格/标点会让线标套管与导出表格难认，按连接器汇总一条）。
         网线没有逐根线号，跳过。 */
  list.forEach(function (c) {
    if (c.kind === 'rj45') return;
    var nos = [], why = {}, first = null;
    (c.pins || []).forEach(function (p, i) {
      var bad = wireBadChars(p.wire);
      if (!bad) return;
      nos.push(p.no);
      if (why[bad] == null) { why[bad] = 1; }
      if (first == null) first = i;
    });
    if (!nos.length) return;
    push('warn', 'wire_format', c.label + '：' + nos.length + ' 针线号格式可疑',
      '针号 ' + pinListText(nos) + '（' + Object.keys(why).join('、') +
      '）：空格会让一个线号看起来像两个，逗号与引号会打乱导出的表格列；+X1、X1:5、-W1、接地线 这类写法都没问题',
      c.id, first);
  });
  /* 6. 单针填写完整性（网线不要求线号） */
  list.forEach(function (c) {
    var isRj = c.kind === 'rj45';
    var noColor = [], noWire = [], noName = [], undef = [];
    (c.pins || []).forEach(function (p, i) {
      if (!p.name) {
        undef.push(p.no);
        if (p.wire || p.color || p.note) noName.push(p.no);
        return;
      }
      if (!p.color) noColor.push(p.no);
      if (!isRj && !p.wire) noWire.push(p.no);
    });
    if (noName.length) {
      push('warn', 'name_missing', c.label + '：' + noName.length + (isRj ? ' 触点' : ' 针') + '填了线号/颜色却没有功能名',
        (isRj ? '触点 ' : '针号 ') + pinListText(noName) + '：出图与接线表按功能名显示，空功能名会被算作未定义针脚', c.id, noName[0] - 1);
    }
    if (noColor.length) {
      push('warn', 'no_color', c.label + '：' + noColor.length + (isRj ? ' 触点' : ' 针') + '未指定线色',
        (isRj ? '触点 ' : '针号 ') + pinListText(noColor) + '：可用「功能预设」套用 T568A / T568B 线序', c.id, noColor[0] - 1);
    }
    if (noWire.length) {
      push('warn', 'no_wire', c.label + '：' + noWire.length + ' 针未填线号',
        '针号 ' + pinListText(noWire) + '：穿线施工时缺线号无法对线', c.id, noWire[0] - 1);
    }
    if (undef.length && undef.length < (c.pins || []).length) {
      push('info', 'undef', c.label + '：' + undef.length + (isRj ? ' 触点' : ' 针') + '未定义',
        (isRj ? '触点 ' : '针号 ') + pinListText(undef) + '（空置针脚仍会画在图上，只是不进接线表）', c.id, undef[0] - 1);
    }
  });
  /* 6b. 网线线对：每对必须压在允许的触点上（蓝 4/5、棕 7/8、橙绿 1/2 或 3/6）。
         打散线对在 10/100 下可能还能通，但千兆必定失败，按提示级报。 */
  list.forEach(function (c) {
    if (c.kind !== 'rj45') return;
    rj45PairIssues(c.pins).forEach(function (it) {
      push('warn', 'rj45_pair', c.label + '：' + it.name + '被打散',
        it.msg + '；T568A/B 只交换橙绿两对，蓝、棕两对位置固定', c.id, it.pins[0] - 1);
    });
    if (c.pins.length === 8 && c.pins.every(function (p) { return !!p.color; }) && !rj45Std(c.pins)) {
      push('info', 'rj45_order', c.label + '：线序不是 T568A / T568B',
        '当前为「' + rj45OrderText(c.pins) + '」；若不是有意做成非标线，建议用「功能预设」套用 T568A 或 T568B', c.id, 0);
    }
  });
  var order = { error: 0, warn: 1, info: 2 };
  return out.sort(function (x, y) { return order[x.level] - order[y.level]; });
}

function auditSummary(issues) {
  var s = { error: 0, warn: 0, info: 0 };
  (issues || []).forEach(function (i) { if (s[i.level] != null) s[i.level]++; });
  return s;
}

/* 对接对照表 CSV：每个对接对逐针一行（两端全空的针脚不列入） */
function mateToCSV(conns) {
  var lines = ['A端位号,A端针号,A端功能,A端线号,B端位号,B端针号,B端功能,B端线号,判定'];
  matedPairs(conns).forEach(function (pr) {
    mateRows(pr.a, pr.b).forEach(function (r) {
      if (!r.judge) return;
      lines.push([
        csvCell(pr.a.label), csvCell(r.no), csvCell(r.aName), csvCell(r.aWire),
        csvCell(pr.b.label), csvCell(r.no), csvCell(r.bName), csvCell(r.bWire), csvCell(r.judge)
      ].join(','));
    });
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function escAttr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sanitizeName(s) {
  return String(s || 'file').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 60);
}

function todayStr() {
  var d = new Date();
  var mm = String(d.getMonth() + 1); while (mm.length < 2) mm = '0' + mm;
  var dd = String(d.getDate()); while (dd.length < 2) dd = '0' + dd;
  return d.getFullYear() + '-' + mm + '-' + dd;
}

var _uid = 1;
function uid(p) { return p + Date.now().toString(36) + (_uid++); }

/* 解析连接器规格：返回 { kind, title, ...布局参数 } */
function resolveSpec(conn) {
  if (conn.kind === 'db') {
    for (var i = 0; i < DB_LIB.length; i++) {
      if (DB_LIB[i].id === conn.model) return { kind: 'db', title: DB_LIB[i].id, rows: DB_LIB[i].rows.slice() };
    }
    var rows = String(conn.cRows || '5,4').split(',').map(function (s) { return parseInt(s.trim(), 10); })
      .filter(function (v) { return v > 0 && v < 100; });
    return { kind: 'db', title: '自定义 D-Sub', rows: rows.length ? rows : [5, 4] };
  }
  if (conn.kind === 'rect') {
    return { kind: 'rect', title: '自定义矩形', cols: clamp(conn.cCols || 3, 1, 8), rowsN: clamp(conn.cRowsN || 3, 1, 8) };
  }
  if (conn.kind === 'rj45') {
    return { kind: 'rj45', title: 'RJ45', pins: RJ45_LIB[0].pins };
  }
  for (var j = 0; j < CIRCLE_LIB.length; j++) {
    var m = CIRCLE_LIB[j];
    if (m.id === conn.model) {
      var mode = conn.ringMode || '';
      return {
        kind: 'circle', title: m.id, dia: m.dia, pins: m.pins,
        rings: circleRings(m.pins, mode), catalog: gxRings(m.pins),
        dir: conn.cwDir === -1 ? -1 : 1, ringMode: mode,
        amp: m.amp, volt: m.volt, contact: m.contact, thread: m.thread, panel: m.panel, note: m.note
      };
    }
  }
  var cp = clamp(conn.cPins || 4, 1, 24);
  var cm = conn.ringMode || '';
  return {
    kind: 'circle', title: '自定义圆形', dia: 16, pins: cp,
    rings: circleRings(cp, cm), catalog: gxRings(cp),
    dir: conn.cwDir === -1 ? -1 : 1, ringMode: cm, note: ''
  };
}

/* 连接器总针数 */
function pinCount(conn) {
  var s = resolveSpec(conn);
  if (s.kind === 'db') return s.rows.reduce(function (a, b) { return a + b; }, 0);
  if (s.kind === 'rect') return s.cols * s.rowsN;
  return s.pins;
}

/* ---------------- 状态 ---------------- */
var state = null;

/* v4 及更早的中心针开关有两个字段：自定义圆形用 cCenter，库内 GX 型号用 centerOverride
   （undefined 表示跟随目录）。v5 起统一为 ringMode，旧数据按原样落地。 */
function migrateRingMode(c) {
  if (c.ringMode != null) return c.ringMode;
  if (c.kind !== 'circle') return '';
  if (c.model === 'CUSTOM') {
    if (c.cCenter === true) return 'center';
    if (c.cCenter === false) return 'flat';
  } else if (c.centerOverride === true) {
    return 'center';
  } else if (c.centerOverride === false) {
    return 'flat';
  }
  return '';
}

function makeConn(o) {
  var conn = {
    id: o.id || uid('c'),
    label: o.label || 'X1',
    kind: o.kind,
    model: o.model,
    gender: o.gender || 'male',
    desc: o.desc || '',
    mateId: o.mateId || '',
    pins: []
  };
  if (o.cPins != null) conn.cPins = o.cPins;
  if (o.ringMode != null) conn.ringMode = o.ringMode;
  if (o.cRows != null) conn.cRows = o.cRows;
  if (o.cCols != null) conn.cCols = o.cCols;
  if (o.cRowsN != null) conn.cRowsN = o.cRowsN;
  if (o.cwDir != null) conn.cwDir = o.cwDir;
  if (o.femaleMirror != null) conn.femaleMirror = o.femaleMirror;
  syncPins(conn);
  if (o.pinsData) {
    o.pinsData.forEach(function (d, i) {
      if (conn.pins[i]) {
        conn.pins[i].name = d[0] || '';
        conn.pins[i].color = d[1] || '';
        conn.pins[i].wire = d[2] || '';
        conn.pins[i].note = d[3] || '';
      }
    });
  }
  return conn;
}

/* 规格变化后重整针脚数组（尽量保留已有配置） */
function syncPins(conn) {
  var n = pinCount(conn);
  var old = conn.pins || [];
  var pins = [];
  for (var i = 0; i < n; i++) {
    var p = old[i] || {};
    pins.push({ no: i + 1, name: p.name || '', color: p.color || '', wire: p.wire || '', note: p.note || '' });
  }
  conn.pins = pins;
}

function defaultState() {
  /* 编码器回路示例：X1（驱动端针头）与 X4（电机端孔座）针脚一一对应，用于演示对接校验与对照表 */
  var encPins = [
    ['编码器 A+', 'OG', 'W101', ''],
    ['编码器 A-', 'OG', 'W102', ''],
    ['编码器 B+', 'YE', 'W103', ''],
    ['编码器 B-', 'YE', 'W104', ''],
    ['编码器 Z+', 'PU', 'W105', ''],
    ['编码器 Z-', 'PU', 'W106', ''],
    ['+5V', 'RD', 'W107', ''],
    ['0V', 'BU', 'W108', '']
  ];
  var st = {
    project: { name: '示例项目 · 伺服驱动器接线', no: 'AVX-2026-001', ver: 'V1.0', author: '制图', date: todayStr() },
    connectors: [
      makeConn({
        label: 'X1', kind: 'circle', model: 'GX16-8', gender: 'male', desc: '伺服电机编码器',
        pinsData: encPins
      }),
      makeConn({
        label: 'X2', kind: 'db', model: 'DB9', gender: 'male', desc: 'RS-232 通信',
        pinsData: [
          ['DCD', 'PK', 'W201', '载波检测'],
          ['RXD', 'WH', 'W202', '接收'],
          ['TXD', 'GY', 'W203', '发送'],
          ['DTR', 'GN', 'W204', '终端就绪'],
          ['GND', 'BK', 'W205', '信号地'],
          ['DSR', 'CY', 'W206', '设备就绪'],
          ['RTS', 'YE', 'W207', '请求发送'],
          ['CTS', 'OG', 'W208', '允许发送'],
          ['RI', 'PU', 'W209', '振铃']
        ]
      }),
      makeConn({
        label: 'X3', kind: 'circle', model: 'GX12-4', gender: 'female', desc: '三相电机电源',
        pinsData: [
          ['U 相', 'BN', 'L1', ''],
          ['V 相', 'BK', 'L2', ''],
          ['W 相', 'GY', 'L3', ''],
          ['PE 保护地', 'YEGN', 'PE', '']
        ]
      }),
      makeConn({
        label: 'X4', kind: 'circle', model: 'GX16-8', gender: 'female', desc: '电机端编码器插座',
        pinsData: encPins
      }),
    ],
    selected: null,
    selectedPin: 0,
    selectedPins: [0],
    lastPinIdx: null,
    pinFilter: 'all',
    pinSearch: '',
    connFilter: '',
    exportGender: 'both',
    viewFaces: { male: 'front', female: 'front' },
    exportStyle: 'full',
    exportScale: 2,
    showUndefined: true,
    showLeads: true,
    customFunctions: [
      { id: 'f_demo1', name: '电机抱闸', color: 'OG', note: '+24V 输出' },
      { id: 'f_demo2', name: '使能信号', color: 'YE', note: '' },
      { id: 'f_demo3', name: '屏蔽层', color: 'GY', note: '单端接地' }
    ],
    customPresets: []
  };
  st.connectors[0].mateId = st.connectors[3].id;   /* X1 ↔ X4 互为对接对象 */
  st.connectors[3].mateId = st.connectors[0].id;
  return st;
}

/* 导入加固①：把 JSON / localStorage 里的一条记录变成可用连接器。
   认不出来就返回 null（调用方计数并跳过），免得半截数据画出错误芯数的针脚。 */
function connFromRecord(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  var kind = c.kind;
  if (kind !== 'db' && kind !== 'circle' && kind !== 'rect' && kind !== 'rj45') {
    /* kind 丢失/写错时按型号与几何字段回收：型号库全局唯一，能对上就恢复类别 */
    if (DB_LIB.some(function (m) { return m.id === c.model; })) kind = 'db';
    else if (CIRCLE_LIB.some(function (m) { return m.id === c.model; })) kind = 'circle';
    else if (RJ45_LIB.some(function (m) { return m.id === c.model; })) kind = 'rj45';
    else if (typeof c.cCols === 'number' && typeof c.cRowsN === 'number') kind = 'rect';
    else if (typeof c.cRows === 'string' && /^\d+(\s*,\s*\d+)+$/.test(c.cRows.trim())) kind = 'db';
    else if (typeof c.cPins === 'number') kind = 'circle';
    else return null;
  }
  var pins = Array.isArray(c.pins) ? c.pins : [];
  return makeConn({
    id: c.id, label: c.label, kind: kind, model: c.model, gender: c.gender, desc: c.desc,
    cPins: c.cPins, ringMode: migrateRingMode({ kind: kind, model: c.model, ringMode: c.ringMode, cCenter: c.cCenter, centerOverride: c.centerOverride }),
    cRows: c.cRows, cCols: c.cCols, cRowsN: c.cRowsN,
    cwDir: c.cwDir, femaleMirror: c.femaleMirror, mateId: c.mateId,
    pinsData: pins.map(function (p) {
      p = p && typeof p === 'object' ? p : {};
      return [p.name, p.color, p.wire, p.note];
    })
  });
}

/* 导入加固②：同一 id 出现两次会让 findConn / mateId 指向错乱。
   保留第一条，后面的重新分配 id；指向重复 id 的对接关系改指向被保留的那条。 */
function dedupeIds(conns) {
  var list = conns || [], seen = {}, alias = {};
  list.forEach(function (c) {
    if (!seen[c.id]) { seen[c.id] = c; return; }
    var old = c.id;
    c.id = uid('c');
    alias[old] = seen[old].id;
  });
  if (!Object.keys(alias).length) return list;
  list.forEach(function (c) { if (c.mateId && alias[c.mateId]) c.mateId = alias[c.mateId]; });
  return list;
}

/* 导入加固③：整批转换 + 去重，并统计被跳过的记录数（loadState 与 openJSON 共用） */
function connectorsFrom(arr) {
  var out = [], skipped = 0;
  (Array.isArray(arr) ? arr : []).forEach(function (c) {
    var conn = connFromRecord(c);
    if (conn) out.push(conn);
    else skipped++;
  });
  return { connectors: dedupeIds(out), skipped: skipped };
}

function loadState() {
  try {
    if (typeof localStorage === 'undefined') return null;
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    var d = JSON.parse(raw);
    if (!d || !Array.isArray(d.connectors)) return null;
    var s = defaultState();
    s.project = Object.assign(s.project, d.project || {});
    s.connectors = connectorsFrom(d.connectors).connectors;
    s.selected = s.connectors.length ? s.connectors[0].id : null;
    s.selectedPin = 0;
    s.exportGender = (d.exportGender === 'male' || d.exportGender === 'female') ? d.exportGender : 'both';
    s.viewFaces = normalizeViewFaces(d.viewFaces);
    s.exportStyle = EXPORT_STYLES.some(function (x) { return x.id === d.exportStyle; }) ? d.exportStyle : 'full';
    s.exportScale = (d.exportScale === 1 || d.exportScale === 3) ? d.exportScale : 2;
    s.showUndefined = d.showUndefined !== false;
    s.customFunctions = normalizeCustomFunctions(d.customFunctions);
    s.customPresets = normalizeCustomPresets(d.customPresets);
    return s;
  } catch (e) { return null; }
}

/* ---------------- 撤销 / 重做 ----------------
 * 内存快照栈：保存 project / connectors / customFunctions / customPresets。
 * pending = 当前最新状态；连续 UNDO_MERGE_MS 内的编辑合并为一段，
 * 新段开始时把 pending（上一段终态）压入撤销栈；上限 UNDO_LIMIT 步。 */
var undoStack = [];
var redoStack = [];
var UNDO_LIMIT = 60;
var UNDO_MERGE_MS = 700;
var pendingSnap = null;      /* 当前最新状态快照 */
var lastSnapAt = 0;          /* 上次状态变更时间 */

function dataSnapshot() {
  return JSON.stringify({
    project: state.project,
    connectors: state.connectors,
    customFunctions: state.customFunctions,
    customPresets: state.customPresets
  });
}

/* 每次数据变更时调用：开启新的一段编辑时，把上一段终态压入撤销栈 */
function noteDataChange(force) {
  var now = Date.now();
  var cur = dataSnapshot();
  if (cur === pendingSnap) return;          /* 无实质变化 */
  if (force || now - lastSnapAt >= UNDO_MERGE_MS) {
    if (pendingSnap != null) {
      undoStack.push(pendingSnap);
      if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    }
    redoStack = [];
  }
  pendingSnap = cur;
  lastSnapAt = now;
}

/* 让紧接的一次改动单独成为一段撤销记录：删除 / 清空 / 套用预设前调用，
   提示条上的「撤销」才能精确退回这一步而不是更早的一段连续编辑 */
var actionMark = null;
function breakUndoSegment() {
  lastSnapAt = 0;
  actionMark = dataSnapshot();
}
/* 该操作是否真的改了数据（没改就别显示撤销按钮，免得退掉上一步） */
function changedSinceMark() {
  return actionMark != null && dataSnapshot() !== actionMark;
}

function restoreSnapshot(snap) {
  var d = JSON.parse(snap);
  var keepSel = state.selected;
  state.project = d.project;
  state.connectors = d.connectors.map(function (c) {
    return makeConn({
      id: c.id, label: c.label, kind: c.kind, model: c.model, gender: c.gender, desc: c.desc,
      cPins: c.cPins, ringMode: migrateRingMode(c), cRows: c.cRows, cCols: c.cCols, cRowsN: c.cRowsN,
      cwDir: c.cwDir, femaleMirror: c.femaleMirror, mateId: c.mateId,
      pinsData: (c.pins || []).map(function (p) { return [p.name, p.color, p.wire, p.note]; })
    });
  });
  state.customFunctions = normalizeCustomFunctions(d.customFunctions);
  state.customPresets = normalizeCustomPresets(d.customPresets);
  var exists = state.connectors.some(function (c) { return c.id === keepSel; });
  state.selected = exists ? keepSel : (state.connectors.length ? state.connectors[0].id : null);
  if (!state.selected || state.selectedPin >= (getSel() ? getSel().pins.length : 0)) state.selectedPin = 0;
  state.selectedPins = [state.selectedPin];
  closePinEditor();   /* 针脚编辑器引用的连接器/索引可能已失效，先关闭 */
  renderAll();
  saveState();
}

function doUndo() {
  if (!undoStack.length) { toast('没有可撤销的操作'); return; }
  var prev = undoStack.pop();
  redoStack.push(pendingSnap);
  if (redoStack.length > UNDO_LIMIT) redoStack.shift();
  restoreSnapshot(prev);
  pendingSnap = prev;
  lastSnapAt = 0;   /* 撤销后立即接受新的编辑起点 */
  toast('已撤销');
}

function doRedo() {
  if (!redoStack.length) { toast('没有可重做的操作'); return; }
  var next = redoStack.pop();
  undoStack.push(pendingSnap);
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  restoreSnapshot(next);
  pendingSnap = next;
  lastSnapAt = 0;
  toast('已重做');
}

function updateUndoButtons() {
  var u = document.getElementById('btnUndo');
  var r = document.getElementById('btnRedo');
  if (u) u.disabled = !undoStack.length;
  if (r) r.disabled = !redoStack.length;
}

var saveTimer = null;
function saveStateDebounced() {
  noteDataChange(false);
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 400);
}
function saveState() {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LS_KEY, JSON.stringify({
      project: state.project, connectors: state.connectors,
      exportGender: state.exportGender, viewFaces: state.viewFaces,
      exportStyle: state.exportStyle, exportScale: state.exportScale,
      showUndefined: state.showUndefined, showLeads: state.showLeads,
      customFunctions: state.customFunctions, customPresets: state.customPresets
    }));
  } catch (e) { /* 忽略存储失败 */ }
}

function getSel() {
  for (var i = 0; i < state.connectors.length; i++) {
    if (state.connectors[i].id === state.selected) return state.connectors[i];
  }
  return null;
}

function nextLabel() {
  var max = 0;
  state.connectors.forEach(function (c) {
    var m = String(c.label || '').match(/^X(\d+)$/i);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return 'X' + (max + 1);
}

function usedColors() {
  var set = [];
  state.connectors.forEach(function (c) {
    (c.pins || []).forEach(function (p) {
      if (p.color && COLOR_MAP[p.color] && set.indexOf(p.color) < 0) set.push(p.color);
    });
  });
  return set;
}

/* ---------------- SVG 基础 ---------------- */
function el(tag, attrs, parent) {
  var e = document.createElementNS(SVGNS, tag);
  if (attrs) {
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    }
  }
  if (parent) parent.appendChild(e);
  return e;
}
function txt(parent, x, y, str, o) {
  o = o || {};
  var t = el('text', {
    x: x, y: y,
    'font-family': FONT,
    'font-size': o.size || 12,
    'font-weight': o.weight || 'normal',
    'text-anchor': o.anchor || 'middle',
    fill: o.fill || '#1f2937'
  }, parent);
  if (o.halo) {
    /* 白色描边晕圈：引线/外壳穿过文字时仍能看清字形 */
    t.setAttribute('paint-order', 'stroke');
    t.setAttribute('stroke', o.haloColor || '#ffffff');
    t.setAttribute('stroke-width', String(o.halo));
    t.setAttribute('stroke-linejoin', 'round');
  }
  t.textContent = String(str == null ? '' : str);
  return t;
}

/* 给针脚形状挂 data-pin 与悬停提示：预览图中点击该形状即可直接编辑此针
   （data-pin / <title> 对导出 SVG 无副作用，仅作为元数据存在） */
function pinTip(shape, no, cfg, kind) {
  shape.setAttribute('data-pin', String(no));
  var t = el('title', null, shape);
  t.textContent = no + (kind === 'rj45' ? ' 号触点 · ' : ' 号针 · ') +
    ((cfg && cfg.name) ? cfg.name : '未定义') + '（点击编辑）';
  return shape;
}

/* ---------------- 连接器视图绘制 ---------------- */

/* 生成单个连接器的单视图
   gender: male=针头(公) / female=孔座(母)
   face:   front=针孔面(配合面) / solder=焊接面(背面接线面)
   style:  full/simple/view/mini（mini 时紧凑绘制、不画引线标注）
   注意：连接器图始终绘制全部针脚；「显示未定义针脚」开关只影响右栏针脚
   定义表与导出接线表的行，不在图上隐藏任何针脚。 */
function buildConnectorDiagram(conn, gender, face, style) {
  face = face || 'front';
  style = style || 'full';
  var spec = resolveSpec(conn);
  var compact = style === 'mini';
  /* 功能引线标注总开关（预览条「功能引线」）：多针型号画出来图会变高，可随时关掉 */
  var showLeads = !state || state.showLeads !== false;
  var mirror = needMirror(gender, face, conn.femaleMirror);
  var b = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 };
  function mark(x0, y0, x1, y1) {
    if (x0 < b.minX) b.minX = x0;
    if (y0 < b.minY) b.minY = y0;
    if (x1 > b.maxX) b.maxX = x1;
    if (y1 > b.maxY) b.maxY = y1;
  }
  var g = document.createElementNS(SVGNS, 'g');
  if (spec.kind === 'db') drawDB(g, conn, spec, mark, gender, mirror, compact, showLeads);
  else if (spec.kind === 'rect') drawRect(g, conn, spec, mark, gender, mirror, compact, showLeads);
  else if (spec.kind === 'rj45') drawRJ45(g, conn, spec, mark, gender, mirror, compact, face);
  else drawCircle(g, conn, spec, mark, gender, mirror, compact, showLeads);

  /* 视图标题（观察面 · 型号 · 公/母；RJ45 追加 T568 判定） */
  var capY = b.maxY + 20;
  var cap = faceTag(face, spec.kind) + ' · ' + spec.title + ' · ' + genderTag(gender, spec.kind);
  if (spec.kind === 'rj45') cap += ' · ' + rj45StdText(conn.pins) + ' · 1 号在' + (mirror ? '左' : '右');
  txt(g, 0, capY, cap, { size: compact ? 10 : 11, fill: '#6b7280', anchor: 'middle' });
  b.maxY = capY + 4;
  var pad = compact ? 8 : 12;
  return { g: g, minX: b.minX, minY: b.minY, w: (b.maxX - b.minX) + pad * 2, h: (b.maxY - b.minY) + pad * 2 };
}

/* 通用功能名引线标注：垂直引出 + 贪心分层避让，避免长功能名互相重叠。
   items: [{ x, y, name, color, dir, from }]
     x/y   针脚中心；name 功能名（空则跳过）；color 线色 hex（可为 null）
     dir   -1 向上引出 / +1 向下引出
     from  引线起点距针脚中心的垂直距离（需越过针脚半径与编号文字）
   opts:  { size 字号, layerH 每层高度, maxLayer 最大层数, baseUp 向上第一层基线 y,
            baseDown 向下第一层基线 y }
   文字按 x 升序分配层：同层内区间不重叠则同层，冲突就往外再叠一层。
   这样 DB25 / DB37 / HD 多针型号、自定义矩形也能把功能名标出来，不会挤成一团。 */
/* 针脚功能名就近标注：功能名直接写在对应针脚的正上方或正下方（不再从图边绕长引线）。
   逐个候选定位，避让其它针脚和已放标签；同一位置放不下时向同侧叠层并补一小段连接线，
   保持功能名与针脚的归属清楚。
   items: { x, y, rx, ry, name, color, dir? } — dir: -1 优先上方，1 优先下方，省略则自动 */
function nearPinLabels(g, mark, items, opts) {
  opts = opts || {};
  var size = opts.size || 11.5;
  var gap = opts.gap != null ? opts.gap : 4;
  var maxLevel = opts.maxLevel || 5;
  var list = items.filter(function (it) { return it.name; });
  if (!list.length) return;
  var H = size + 3;
  var padX = 2;
  var BOLD_W = 1.12; /* 功能名加粗后字宽约增 12%，宽度估算与避让均按此放大 */
  var ep = opts.pinPad != null ? opts.pinPad : 1.5;
  var pinBoxes = items.map(function (it) {
    var px = it.rx != null ? it.rx : it.r, py = it.ry != null ? it.ry : it.r;
    return { x0: it.x - px - ep, y0: it.y - py - ep, x1: it.x + px + ep, y1: it.y + py + ep };
  });
  var placed = [];
  function hits(box, self) {
    for (var i = 0; i < pinBoxes.length; i++) {
      if (items[i] === self) continue;
      var p = pinBoxes[i];
      if (box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0) return true;
    }
    if (opts.avoid) {
      for (var k = 0; k < opts.avoid.length; k++) {
        var a = opts.avoid[k];
        if (box.x0 < a.x1 && box.x1 > a.x0 && box.y0 < a.y1 && box.y1 > a.y0) return true;
      }
    }
    for (var j = 0; j < placed.length; j++) {
      var b = placed[j];
      if (box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0) return true;
    }
    return false;
  }
  function makeBox(it, dir, lv, dx) {
    var w = estTextWidth(it.name, size) * BOLD_W + padX * 2;
    var px = it.rx != null ? it.rx : it.r, py = it.ry != null ? it.ry : it.r;
    var off = lv * (H + 3);
    var cx = it.x + dx;
    var x0 = cx - w / 2, x1 = cx + w / 2;
    var y0, y1;
    if (dir === -1) { y1 = it.y - py - gap - off; y0 = y1 - H; }
    else { y0 = it.y + py + gap + off; y1 = y0 + H; }
    return { owner: it, cx: cx, x0: x0, x1: x1, y0: y0, y1: y1, dir: dir, lv: lv, dx: dx };
  }
  list.forEach(function (it) {
    var pref = it.dir === 1 ? 1 : (it.dir === -1 ? -1 : (it.y <= 0 ? -1 : 1));
    var w = estTextWidth(it.name, size) * BOLD_W + padX * 2;
    /* 候选：首选方向/反方向 × 叠层 0..maxLevel-1；同层再尝试小幅左右错位（圆形针环内环很有用） */
    var nudge = [0, -Math.round(w * 55) / 100, Math.round(w * 55) / 100, -(Math.round(w / 2) + 4), Math.round(w / 2) + 4];
    var pick = null;
    for (var lv = 0; lv < maxLevel && !pick; lv++) {
      var order = [pref, -pref];
      for (var oi = 0; oi < 2 && !pick; oi++) {
        for (var ni = 0; ni < nudge.length && !pick; ni++) {
          var b = makeBox(it, order[oi], lv, nudge[ni]);
          if (!hits(b, it)) pick = b;
        }
      }
    }
    if (!pick) pick = makeBox(it, pref, maxLevel, 0);
    placed.push(pick);
  });
  /* 仅叠层（lv>0）补一小段竖直连接线，贴近归属针脚 */
  placed.forEach(function (b) {
    if (b.lv <= 0) return;
    var it = b.owner;
    var py = it.ry != null ? it.ry : it.r;
    var ya = it.y + b.dir * (py + 1);
    var yb = b.dir === -1 ? b.y1 : b.y0;
    el('line', { x1: it.x, y1: ya, x2: b.cx, y2: yb, stroke: it.color || '#90a4ae', 'stroke-width': 1 }, g);
    mark(Math.min(it.x, b.cx) - 1, Math.min(ya, yb), Math.max(it.x, b.cx) + 1, Math.max(ya, yb));
  });
  var labelFill = opts.fill || '#1f2937';
  var labelHalo = opts.haloColor || '#ffffff';
  placed.forEach(function (b) {
    var it = b.owner;
    txt(g, b.cx, b.y0 + size - 1, it.name, { size: size, anchor: 'middle', fill: labelFill, weight: 700, halo: 3, haloColor: labelHalo });
    mark(b.x0, b.y0, b.x1, b.y1);
  });
}

/* 圆形航空插头：外壳 + 键槽 + 针脚(公)/孔位(母) + 功能引线标注（始终画全部针脚） */
function drawCircle(g, conn, spec, mark, gender, mirror, compact, showLeads) {
  var rings = spec.rings;
  var maxRing = Math.max.apply(null, rings);
  var labelSize = 11.5, labelH = labelSize + 3;
  var pinR = compact ? (maxRing <= 5 ? 9 : 8) : (maxRing <= 5 ? 15 : (maxRing <= 8 ? 12 : 10));
  var outerN = rings[0] || 1;
  var outerR, shellR;
  if (compact) {
    shellR = 30 + spec.dia * 1.1;
    outerR = shellR * (rings.length > 1 ? 0.66 : 0.62);
  } else {
    /* 针环半径同时满足：相邻针不碰、相邻功能名放得下；外壳再为针脚上方/下方的功能名留出环带 */
    var maxLw = 0;
    conn.pins.forEach(function (cp) { if (cp && cp.name) maxLw = Math.max(maxLw, estTextWidth(cp.name, labelSize) * 1.12 + 4); });
    var sc = Math.max(0.25, Math.sin(Math.PI / Math.max(outerN, 3)));
    var st = Math.max(0.3, Math.sin(2 * Math.PI / Math.max(outerN, 3)));
    var rPins = (2 * pinR + 10) / (2 * sc);
    var rLabels = (maxLw + 8) / st;
    var rBase = 0.62 * (48 + spec.dia * 1.8);
    outerR = Math.max(rBase, rPins, rLabels);
    var margin = (showLeads === false) ? 14 : (3 + labelH + 10);
    shellR = outerR + pinR + margin;
  }
  var ringR = outerR;
  var pins = computeCirclePins(rings, ringR, spec.dir, 0.45);
  if (mirror) pins = mirrorPins(pins);

  /* 外壳与内圈 */
  el('circle', { cx: 0, cy: 0, r: shellR, fill: '#f0f3f6', stroke: '#37474f', 'stroke-width': compact ? 1.8 : 2.5 }, g);
  mark(-shellR, -shellR, shellR, shellR);
  el('circle', { cx: 0, cy: 0, r: shellR - 9, fill: 'none', stroke: '#b6c2cd', 'stroke-width': 1.2 }, g);

  /* 顶部定位键槽（防呆） */
  el('rect', { x: -7, y: -shellR - 4, width: 14, height: 16, rx: 3, fill: '#37474f' }, g);
  mark(-7, -shellR - 4, 7, -shellR + 12);

  /* 针脚：公/母、针孔面/焊接面统一同一套着色规则（线色填充 + 深色描边 + 按亮度选编号色） */
  pins.forEach(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var col = (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null;
    pinTip(el('circle', { cx: p.x, cy: p.y, r: pinR, fill: col || '#ffffff', stroke: '#263238', 'stroke-width': 1.5 }, g), p.no, cfg);
    var tcol = col ? (luminance(col) > 0.62 ? '#1f2937' : '#ffffff') : '#1f2937';
    txt(g, p.x, p.y + pinR * 0.36, String(p.no), { size: Math.max(6, pinR * 0.88), fill: tcol, weight: 600 });
  });

  /* 功能名就近标注：写在各自针脚的正上方或正下方，自动避让相邻针脚 */
  if (compact || showLeads === false) return;
  var items = pins.map(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var dir = p.y > 1 ? 1 : -1;
    return {
      x: p.x, y: p.y, rx: pinR, ry: pinR, name: cfg.name || '',
      color: (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null,
      dir: dir
    };
  });
  nearPinLabels(g, mark, items, { size: labelSize, gap: 3, maxLevel: 6 });
}

/* D-Sub 防呆外壳路径：上宽下窄的梯形（D 形屏蔽罩），四角小圆角。
   x,y 为包围盒左上角；w 为上边宽；h 高；t 为下边每侧内收量（斜边水平投影）；r 圆角半径 */
function dbShellPath(x, y, w, h, t, r) {
  var L = Math.sqrt(t * t + h * h) || 1;
  var ux = t / L, uy = h / L;
  var n = function (v) { return Math.round(v * 100) / 100; };
  var A = { x: x, y: y }, B = { x: x + w, y: y }, C = { x: x + w - t, y: y + h }, D = { x: x + t, y: y + h };
  return 'M' + n(A.x + r) + ',' + n(A.y) +
    ' H' + n(B.x - r) +
    ' Q' + n(B.x) + ',' + n(B.y) + ' ' + n(B.x - r * ux) + ',' + n(B.y + r * uy) +
    ' L' + n(C.x + r * ux) + ',' + n(C.y - r * uy) +
    ' Q' + n(C.x) + ',' + n(C.y) + ' ' + n(C.x - r) + ',' + n(C.y) +
    ' H' + n(D.x + r) +
    ' Q' + n(D.x) + ',' + n(D.y) + ' ' + n(D.x - r * ux) + ',' + n(D.y - r * uy) +
    ' L' + n(A.x + r * ux) + ',' + n(A.y + r * uy) +
    ' Q' + n(A.x) + ',' + n(A.y) + ' ' + n(A.x + r) + ',' + n(A.y) +
    ' Z';
}

/* D-Sub：D 形（梯形）防呆外壳 + 双/多行针脚 + 编号 + 功能名就近标注（始终画全部针脚） */
function drawDB(g, conn, spec, mark, gender, mirror, compact, showLeads) {
  var rows = spec.rows;
  var total = rows.reduce(function (a, b) { return a + b; }, 0);
  var maxRow = Math.max.apply(null, rows);
  var labelSize = 11.5;
  var labelH = labelSize + 3;
  var basePitch = compact ? (maxRow <= 6 ? 22 : (maxRow <= 14 ? 17 : 13)) : (maxRow <= 6 ? 38 : (maxRow <= 14 ? 28 : 22));
  var pitch = basePitch;
  if (!compact) {
    /* 横向列距至少放得下一个最宽的功能名，保证名字写在各自针脚上方/下方时互不重叠 */
    var maxTw = 0;
    conn.pins.forEach(function (cp, i) {
      if (cp && cp.name && i < total) maxTw = Math.max(maxTw, estTextWidth(cp.name, labelSize) * 1.12 + 4);
    });
    pitch = Math.max(basePitch, Math.min(76, maxTw + 6));
  }
  var pinR = compact ? Math.max(4, pitch * 0.34) : Math.max(5.5, Math.min(15, pitch * 0.3));
  /* 行距 / 上下留白放大到能容纳针脚正上方或正下方的功能名（三排型号的中间行也放得下） */
  var rowGap = compact ? pitch * 0.92 : Math.max(pitch * 0.92, pinR * 2 + labelH + 12);
  var pins = computeDBPins(rows, pitch, rowGap);
  if (mirror) pins = mirrorPins(pins);
  var fieldW = (maxRow - 1) * pitch + pitch;
  var rowExtent = (rows.length - 1) * rowGap;
  var sX = compact ? Math.max(9, pitch * 0.45) : Math.max(14, pitch * 0.55);
  var padY = compact ? Math.max(9, pitch * 0.45) : pinR + 4 + labelH + 8;
  var shx = -fieldW / 2 - sX, shy = -rowExtent / 2 - padY;
  var shw = fieldW + sX * 2, shh = rowExtent + padY * 2;

  /* D 形（梯形）外壳：上宽下窄起防误插作用；下边内收量不能挤到末排针脚 */
  var bottomCount = rows[rows.length - 1];
  var taperMax = shw / 2 - ((bottomCount - 1) / 2) * pitch - pinR - 8;
  var taper = Math.max(2, Math.min(shw * 0.09, shh * 0.18, taperMax));
  var inset = 6;
  var outerPath = dbShellPath(shx, shy, shw, shh, taper, compact ? 4 : 7);
  var innerPath = dbShellPath(shx + inset, shy + inset, shw - inset * 2, shh - inset * 2, taper * (shh - inset * 2) / shh, compact ? 3 : 5);

  /* 外壳（D 形屏蔽罩）+ 内框 + 两端安装螺孔 */
  el('path', { d: outerPath, fill: '#f0f3f6', stroke: '#37474f', 'stroke-width': compact ? 1.6 : 2.2 }, g);
  mark(shx, shy, shx + shw, shy + shh);
  el('path', { d: innerPath, fill: 'none', stroke: '#b6c2cd', 'stroke-width': 1.1 }, g);
  if (!compact) {
    el('circle', { cx: shx - 9, cy: 0, r: 4.5, fill: '#cfd8dc', stroke: '#607d8b', 'stroke-width': 1.2 }, g);
    el('circle', { cx: shx + shw + 9, cy: 0, r: 4.5, fill: '#cfd8dc', stroke: '#607d8b', 'stroke-width': 1.2 }, g);
    mark(shx - 14, -6, shx + shw + 14, 6);
  }

  /* 针脚与编号：公/母、针孔面/焊接面统一同一套着色规则（线色填充 + 深色描边 + 按亮度选编号色） */
  pins.forEach(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var col = (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null;
    pinTip(el('circle', { cx: p.x, cy: p.y, r: pinR, fill: col || '#ffffff', stroke: '#263238', 'stroke-width': 1.5 }, g), p.no, cfg);
    var tcol = col ? (luminance(col) > 0.62 ? '#1f2937' : '#ffffff') : '#1f2937';
    txt(g, p.x, p.y + pinR * 0.36, String(p.no), { size: Math.max(6, pinR * 0.88), fill: tcol, weight: 600 });
  });

  /* 功能名就近标注：首行写在针脚上方、末行写在下方、中间行写在对应针脚上方 */
  if (compact || showLeads === false) return;
  var items = pins.map(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var dir = p.row === 0 ? -1 : (p.row === rows.length - 1 ? 1 : -1);
    return {
      x: p.x, y: p.y, rx: pinR, ry: pinR, name: cfg.name || '',
      color: (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null,
      dir: dir
    };
  });
  nearPinLabels(g, mark, items, { size: labelSize, gap: 4 });
}

/* 自定义矩形：网格针脚 + 顶部导向键槽 + 功能引线标注（始终画全部针脚） */
function drawRect(g, conn, spec, mark, gender, mirror, compact, showLeads) {
  var totalR = spec.cols * spec.rowsN;
  var labelSize = 11.5;
  var labelH = labelSize + 3;
  var cell = compact ? 20 : 30;
  var pitchX = compact ? 26 : 40;
  if (!compact) {
    var maxTw = 0;
    conn.pins.forEach(function (cp, i) {
      if (cp && cp.name && i < totalR) maxTw = Math.max(maxTw, estTextWidth(cp.name, labelSize) * 1.12 + 4);
    });
    pitchX = Math.max(40, Math.min(76, maxTw + 6));
  }
  var gapLbl = 4;
  var gapYMin = cell + 2 * (gapLbl + labelH) + 8;
  var pitchY = compact ? 26 : Math.max(pitchX, spec.rowsN > 2 ? gapYMin : pitchX);
  var pins = [];
  var pno = 1;
  for (var r = 0; r < spec.rowsN; r++) {
    for (var c = 0; c < spec.cols; c++) {
      pins.push({ no: pno++, x: (c - (spec.cols - 1) / 2) * pitchX, y: (r - (spec.rowsN - 1) / 2) * pitchY });
    }
  }
  if (mirror) pins = mirrorPins(pins);
  var gw = (spec.cols - 1) * pitchX + cell;
  var gh = (spec.rowsN - 1) * pitchY + cell;
  var sX = 16;
  var padY = compact ? 16 : (cell / 2 + gapLbl + labelH + 8);
  var shx = -gw / 2 - sX, shy = -gh / 2 - padY;
  var shw = gw + sX * 2, shh = gh + padY * 2;
  el('rect', { x: shx, y: shy, width: shw, height: shh, rx: 8, fill: '#f0f3f6', stroke: '#37474f', 'stroke-width': 2.2 }, g);
  mark(shx, shy, shx + shw, shy + shh);
  el('rect', { x: shx + 6, y: shy + 6, width: shw - 12, height: shh - 12, rx: 6, fill: 'none', stroke: '#b6c2cd', 'stroke-width': 1.1 }, g);
  el('rect', { x: -13, y: shy - 3, width: 26, height: 12, rx: 3, fill: '#37474f' }, g);
  mark(-13, shy - 3, 13, shy + 9);
  /* 针脚：公/母、针孔面/焊接面统一同一套着色规则 */
  pins.forEach(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var col = (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null;
    pinTip(el('rect', { x: p.x - cell / 2, y: p.y - cell / 2, width: cell, height: cell, rx: 5, fill: col || '#ffffff', stroke: '#263238', 'stroke-width': 1.5 }, g), p.no, cfg);
    txt(g, p.x, p.y + 4.5, String(p.no), { size: 12, weight: 600, fill: (col && luminance(col) <= 0.62) ? '#ffffff' : '#1f2937' });
  });

  /* 功能名就近标注：首行写在针脚上方、末行写在下方、中间行写在对应针脚上方 */
  if (compact || showLeads === false) return;
  var items = pins.map(function (p) {
    var cfg = conn.pins[p.no - 1] || {};
    var row = Math.floor((p.no - 1) / spec.cols);
    var dir = row === 0 ? -1 : (row === spec.rowsN - 1 ? 1 : -1);
    return {
      x: p.x, y: p.y, rx: cell / 2, ry: cell / 2, name: cfg.name || '',
      color: (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null,
      dir: dir
    };
  });
  nearPinLabels(g, mark, items, { size: labelSize, gap: gapLbl });
}

/* RJ45（8P8C）两种视图：
   front = 配合面：公头画水晶头正面 8 个金手指，母座画网口开口；
   solder = 端接面：公头画 8 个 IDC 压线槽 + 4 对线进护套（压接钳刺破绝缘），
            母座画 110 打线端子（打线刀把线压进槽），都不是焊接。
   针位由 computeRJ45Pins 给出（基准 = 公头配合面，1 号在右）；镜像后母座配合面 / 公头端接面 1 号在左，
   母座端接面（110 打线面在模块背面）1 号在右，视图标题会直接标出朝向。
   线对括号画在视图上方：蓝对固定 4/5、棕对 7/8，橙绿两对在 568A/B 下互换 1/2 与 3/6。 */
function drawRJ45(g, conn, spec, mark, gender, mirror, compact, face) {
  var isMale = gender !== 'female';
  var term = face === 'solder';
  var labelSize = 11.5;
  var pitch = compact ? 16 : 28;
  if (!compact) {
    var maxTw = 0;
    conn.pins.forEach(function (cp) { if (cp && cp.name) maxTw = Math.max(maxTw, estTextWidth(cp.name, labelSize) * 1.12 + 4); });
    pitch = Math.max(28, Math.min(76, maxTw + 10));
  }
  var pw = compact ? 10 : 18;
  var ph = compact ? 20 : 32;
  var bodyW = 7 * pitch + pw + (compact ? 30 : 46);
  var pins = computeRJ45Pins(pitch);
  if (mirror) pins = mirrorPins(pins);
  var cfgOf = function (p) { return conn.pins[p.no - 1] || {}; };
  var colorOf = function (p) {
    var cfg = cfgOf(p);
    return (cfg.color && COLOR_MAP[cfg.color]) ? COLOR_MAP[cfg.color].hex : null;
  };

  if (compact) {
    /* 紧凑版（仅用于图纸缩略） */
    var cH = 46, cY = 0;
    el('rect', { x: -bodyW / 2, y: -cH / 2, width: bodyW, height: cH, rx: 6, fill: isMale ? '#eef2f6' : '#e3e9ef', stroke: '#37474f', 'stroke-width': 1.6 }, g);
    mark(-bodyW / 2, -cH / 2, bodyW / 2, cH / 2);
    pins.forEach(function (p) {
      var cfg = cfgOf(p), col = colorOf(p);
      pinTip(el('rect', { x: p.x - pw / 2, y: cY - ph / 2, width: pw, height: ph, rx: 2.5, fill: col || '#ffffff', stroke: '#263238', 'stroke-width': 1.2 }, g), p.no, cfg, 'rj45');
      var tcol = col ? (luminance(col) > 0.62 ? '#1f2937' : '#ffffff') : '#1f2937';
      txt(g, p.x, cY + 3.5, String(p.no), { size: 9.5, weight: 600, fill: tcol });
    });
    return;
  }

  var cy = isMale ? -8 : -10;      /* 触点 / 端子中心行 y */

  if (isMale) {
    /* ---------------- 水晶头（插头）：插头外形 + 下方卡扣（弹片） ---------------- */
    var mTop = -50, mBottom = 38;
    el('rect', { x: -bodyW / 2, y: mTop, width: bodyW, height: mBottom - mTop, rx: 10, fill: '#eef2f6', stroke: '#37474f', 'stroke-width': 2.2 }, g);
    mark(-bodyW / 2, mTop, bodyW / 2, mBottom);
    /* 下方卡扣：窄颈 + 宽卡头（卡扣朝下，据此区分上下） */
    var lw = Math.min(52, bodyW * 0.24);
    var la = lw * 0.26, lb = lw * 0.5, ly = mBottom;
    var ld = 'M' + (-la) + ',' + ly + ' L' + la + ',' + ly + ' L' + la + ',' + (ly + 10) + ' L' + lb + ',' + (ly + 16) + ' L' + lb + ',' + (ly + 26) + ' L' + (-lb) + ',' + (ly + 26) + ' L' + (-lb) + ',' + (ly + 16) + ' L' + (-la) + ',' + (ly + 10) + ' Z';
    el('path', { d: ld, fill: '#cfd8dc', stroke: '#37474f', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, g);
    mark(-lb, ly, lb, ly + 26);
  } else {
    /* ---------------- 网口（插座）：插座外框 + 深色插口 + 下方防呆卡槽 ---------------- */
    var hTop = -50, hBottom = 50;
    var houseW = bodyW + 18;
    el('rect', { x: -houseW / 2, y: hTop, width: houseW, height: hBottom - hTop, rx: 10, fill: '#e3e9ef', stroke: '#37474f', 'stroke-width': 2.2 }, g);
    mark(-houseW / 2, hTop, houseW / 2, hBottom);
    var openW = bodyW - 20, openTop = -38, openBottom = 26, notchW = Math.min(56, openW * 0.24), notchH = 14;
    var od = 'M' + (-openW / 2) + ',' + openTop + ' H' + (openW / 2) + ' V' + openBottom + ' H' + (notchW / 2) + ' V' + (openBottom + notchH) + ' H' + (-notchW / 2) + ' V' + openBottom + ' H' + (-openW / 2) + ' Z';
    el('path', { d: od, fill: term ? '#37474f' : '#263238', stroke: '#111827', 'stroke-width': 1.2 }, g);
  }

  /* 触点 / 端子：线色填充 + 统一深色描边 + 按亮度选编号色。
     配合面画金色触点框（金手指），端接面画深色槽框（IDC 槽 / 110 端子）。 */
  pins.forEach(function (p) {
    var cfg = cfgOf(p), col = colorOf(p);
    var yTop = cy - ph / 2;
    if (!term) {
      el('rect', { x: p.x - pw / 2 - 3, y: yTop - 3, width: pw + 6, height: ph + 6, rx: 4, fill: '#E6B422', stroke: '#8a6d1a', 'stroke-width': 1 }, g);
    } else {
      el('rect', { x: p.x - pw / 2 - 4, y: yTop - 3, width: pw + 8, height: ph + 6, rx: 3, fill: isMale ? '#37474f' : '#1b262c', stroke: '#111827', 'stroke-width': 1 }, g);
    }
    pinTip(el('rect', { x: p.x - pw / 2, y: yTop, width: pw, height: ph, rx: 2.5, fill: col || '#ffffff', stroke: '#263238', 'stroke-width': 1.3 }, g), p.no, cfg, 'rj45');
    var tcol = col ? (luminance(col) > 0.62 ? '#1f2937' : '#ffffff') : '#1f2937';
    txt(g, p.x, cy + 4.5, String(p.no), { size: 13, weight: 600, fill: tcol });
  });

  /* 功能名就近标注：水晶头写在针脚上方（浅底深字）；网口写在针脚下方（深底浅字） */
  var items = pins.map(function (p) {
    var cfg = cfgOf(p);
    return {
      x: p.x, y: cy, rx: pw / 2, ry: ph / 2, name: cfg.name || '',
      color: colorOf(p), dir: isMale ? -1 : 1
    };
  });
  nearPinLabels(g, mark, items, {
    size: labelSize, gap: 4,
    fill: isMale ? '#1f2937' : '#eceff1',
    haloColor: isMale ? '#ffffff' : '#263238'
  });
}

/* ---------------- 针脚功能表 ---------------- */
/* style: full=完整 5 列 / simple=精简 3 列 / mini=紧凑 3 列 */
function buildTableSVG(allPins, showUndef, style, kind) {
  style = style || 'full';
  var pins = visiblePins(allPins, showUndef);
  var hiddenN = (allPins ? allPins.length : 0) - pins.length;
  var cols = tableCols(style, kind);
  var rowH = tableRowH(style), headH = style === 'mini' ? 22 : 30, miniH = style === 'mini' ? 18 : 24;
  var fs = style === 'mini' ? 0.82 : 1;   /* 字号缩放 */
  var split = (!compactTable(style) && pins.length > 20) ? 2 : 1;
  var per = Math.ceil(pins.length / split);
  var tw = cols.reduce(function (s2, c) { return s2 + c.w; }, 0);
  var gapT = 16;
  var W = tw * split + gapT * (split - 1);
  var H = miniH + headH + per * rowH;
  var g = document.createElementNS(SVGNS, 'g');

  txt(g, 0, 15, (kind === 'rj45' ? '网线线序 / 端接表' : '针脚功能 / 接线表') +
    (hiddenN > 0 ? '（已隐藏 ' + hiddenN + ' 个未定义针脚）' : ''),
    { size: 12.5 * fs, weight: 700, anchor: 'start', fill: '#37474f' });

  for (var sIdx = 0; sIdx < split; sIdx++) {
    var sub = pins.slice(sIdx * per, sIdx * per + per);
    var ox = sIdx * (tw + gapT);
    /* 表头 */
    el('rect', { x: ox, y: miniH, width: tw, height: headH, fill: '#263238' }, g);
    var cx = ox;
    cols.forEach(function (c) {
      txt(g, cx + c.w / 2, miniH + headH / 2 + 4.5 * fs, c.t, { size: 12.5 * fs, weight: 600, fill: '#ffffff' });
      cx += c.w;
    });
    /* 数据行 */
    sub.forEach(function (p, i) {
      var ry = miniH + headH + i * rowH;
      if (i % 2 === 1) el('rect', { x: ox, y: ry, width: tw, height: rowH, fill: '#f3f6fa' }, g);
      var c = COLOR_MAP[p.color];
      /* 第 0 列：针脚号（带颜色块） */
      el('rect', {
        x: ox + 8, y: ry + rowH / 2 - 8, width: 16, height: 16, rx: 3,
        fill: c ? c.hex : '#ffffff',
        stroke: c ? '#455a64' : '#94a3b8',
        'stroke-width': 1,
        'stroke-dasharray': c ? 'none' : '3 2'
      }, g);
      txt(g, ox + 32, ry + rowH / 2 + 4.5, String(p.no), { size: 12.5 * fs, weight: 600, anchor: 'start' });
      /* 其余列按字段绘制 */
      cols.forEach(function (col, ci) {
        if (ci === 0 || !col.f) return;
        var x = ox + cols.slice(0, ci).reduce(function (a2, c2) { return a2 + c2.w; }, 0) + 8;
        var v, fill;
        if (col.f === 'color') {
          v = c ? (c.name + ' ' + c.code) : '—';
          fill = c ? '#1f2937' : '#9aa5b1';
        } else if (col.f === 'pair') {
          var pm = rj45PairOf(p.color);
          v = pm ? ('P' + pm.pair.no + ' ' + pm.pair.name + '·' + (pm.part === 'tip' ? '白' : '实')) : '—';
          fill = pm ? pm.pair.hex : '#9aa5b1';
        } else {
          v = truncate(p[col.f] || '—', col.mx || 12);
          fill = p[col.f] ? '#1f2937' : '#9aa5b1';
        }
        txt(g, x, ry + rowH / 2 + 4.5 * fs, v,
          { size: (col.f === 'color' ? 11.5 : 12) * fs, anchor: 'start', fill: fill });
      });
    });
    /* 表格边框 */
    el('rect', { x: ox, y: miniH, width: tw, height: headH + per * rowH, fill: 'none', stroke: '#b6c2cd', 'stroke-width': 1.2 }, g);
  }
  return { g: g, w: W, h: H };
}

/* 表格是否使用紧凑行距（不拆两栏） */
function compactTable(style) { return style === 'simple' || style === 'mini'; }

/* ---------------- 卡片与整页 ---------------- */

/* 视图选择摘要文字（如「公头:针孔面 母座:双面」） */
function faceSummaryTag(faces, mode, kind) {
  var parts = [];
  var a = kind === 'rj45' ? '水晶头' : '公头';
  var b = kind === 'rj45' ? '网口' : '母座';
  if (mode !== 'female') parts.push(a + ':' + (faces.male === 'both' ? '双面' : faceTag(faces.male, kind)));
  if (mode !== 'male') parts.push(b + ':' + (faces.female === 'both' ? '双面' : faceTag(faces.female, kind)));
  return parts.join(' · ');
}

/* 单个连接器卡片：左侧公/母 × 针孔面/焊接面视图（按 mode 与 faces 取舍），右侧针脚接线表 */
function buildCardSVG(conn, mode, opts) {
  opts = opts || {};
  var spec = resolveSpec(conn);
  var pad = 14, headH = 36, viewGap = 20;
  var gm = mode || 'both';
  var style = opts.style || 'full';
  var faces = opts.faces || { male: 'front', female: 'front' };
  var genders = viewGenders(gm);
  var wantViews = style !== 'table';
  var wantTable = style !== 'view';

  /* 组装视图列表：性别 × 面 */
  var views = [];
  if (wantViews) {
    genders.forEach(function (gd) {
      facesFor(gd, faces[gd] || 'front').forEach(function (fc) {
        views.push({ gender: gd, face: fc, d: buildConnectorDiagram(conn, gd, fc, style) });
      });
    });
  }
  /* 接线表遵循「显示未定义针脚」开关；视图部分由 buildConnectorDiagram 始终画全部针脚 */
  var showUndef = !state || state.showUndefined !== false;
  var tbl = wantTable ? buildTableSVG(conn.pins, showUndef, style, conn.kind) : null;
  var viewsW = views.reduce(function (s, d) { return s + d.d.w; }, 0) + viewGap * Math.max(0, views.length - 1);
  var bodyH = Math.max.apply(null, [tbl ? tbl.h : 0].concat(views.map(function (v) { return v.d.h; })));
  var w = Math.max(style === 'mini' ? 420 : 660, pad + viewsW + (tbl ? 26 + tbl.w : 0) + pad);
  var h = headH + bodyH + pad * 2;
  var g = document.createElementNS(SVGNS, 'g');

  /* 卡片底与标题带（顶部圆角） */
  el('rect', { x: 0, y: 0, width: w, height: h, rx: 8, fill: '#ffffff', stroke: '#c3ccd6', 'stroke-width': 1.5 }, g);
  el('path', {
    d: 'M0,' + headH + ' L0,8 A8,8 0 0 1 8,0 L' + (w - 8) + ',0 A8,8 0 0 1 ' + w + ',8 L' + w + ',' + headH + ' Z',
    fill: '#eef2f7'
  }, g);
  el('line', { x1: 0, y1: headH, x2: w, y2: headH, stroke: '#c3ccd6', 'stroke-width': 1 }, g);
  var headTxt = conn.label + ' · ' + spec.title + ' · ' + conn.pins.length +
    (conn.kind === 'rj45' ? '触点' : '芯') + ' · ' + genderTag(conn.gender, conn.kind) +
    (conn.kind === 'rj45' ? ' · ' + rj45StdText(conn.pins) : '') +
    (gm === 'both' ? ' · 公母对照' : ' · ' + modeTag(gm) + '视图') +
    (style === 'full' || style === 'simple' ? ' · ' + faceSummaryTag(faces, gm, conn.kind) : '');
  txt(g, 12, headH / 2 + 5.5, headTxt, { size: style === 'mini' ? 12.5 : 15, weight: 700, anchor: 'start' });
  if (conn.desc) txt(g, w - 12, headH / 2 + 5, conn.desc, { size: 12, anchor: 'end', fill: '#4b5563' });

  /* 左：连接器视图（公/母 × 针孔面/焊接面，横向排列）；右：针脚表 */
  var vx = pad;
  views.forEach(function (v) {
    var dg = el('g', { transform: 'translate(' + (vx - v.d.minX) + ',' + (headH + pad - v.d.minY) + ')' }, g);
    dg.appendChild(v.d.g);
    vx += v.d.w + viewGap;
  });
  /* 标记针脚归属的连接器：预览时按 data-conn + data-pin 定位点击目标（导出时无副作用） */
  Array.prototype.forEach.call(g.querySelectorAll('[data-pin]'), function (sh) {
    sh.setAttribute('data-conn', conn.id);
  });
  if (tbl) {
    var tg = el('g', { transform: 'translate(' + (pad + viewsW + 26) + ',' + (headH + pad) + ')' }, g);
    tg.appendChild(tbl.g);
  }
  return { g: g, w: w, h: h };
}

function drawTitleBlock(svg, x, y, w, h, P) {
  el('rect', { x: x, y: y, width: w, height: h, fill: '#ffffff', stroke: '#37474f', 'stroke-width': 1.5 }, svg);
  var cw = w / 2, rh = h / 3;
  var rows = [
    ['项目名称', P.name || '—', '图号', P.no || '—'],
    ['制图', P.author || '—', '日期', P.date || '—'],
    ['版本', P.ver || '—', '比例', 'NTS']
  ];
  for (var ri = 1; ri < 3; ri++) {
    el('line', { x1: x, y1: y + ri * rh, x2: x + w, y2: y + ri * rh, stroke: '#90a4ae', 'stroke-width': 1 }, svg);
  }
  el('line', { x1: x + cw, y1: y, x2: x + cw, y2: y + h, stroke: '#90a4ae', 'stroke-width': 1 }, svg);
  rows.forEach(function (row, ri2) {
    for (var ci = 0; ci < 2; ci++) {
      var cx = x + ci * cw, cy2 = y + ri2 * rh;
      txt(svg, cx + 10, cy2 + 18, row[ci * 2], { size: 10.5, anchor: 'start', fill: '#6b7280' });
      txt(svg, cx + cw / 2, cy2 + rh / 2 + 10, truncate(row[ci * 2 + 1], 18), { size: 13.5, weight: 600, fill: '#111827' });
    }
  });
}

/* 紧凑标题栏（简洁/仅视图/仅表格/迷你版使用的一行简栏） */
function drawTitleStrip(svg, x, y, w, h, P) {
  el('rect', { x: x, y: y, width: w, height: h, fill: '#ffffff', stroke: '#37474f', 'stroke-width': 1.2 }, svg);
  var cells = [
    ['项目', truncate(P.name || '—', 22)],
    ['图号', P.no || '—'],
    ['版本', P.ver || '—'],
    ['日期', P.date || '—']
  ];
  var cw = w / cells.length;
  cells.forEach(function (c, i) {
    if (i > 0) el('line', { x1: x + i * cw, y1: y, x2: x + i * cw, y2: y + h, stroke: '#90a4ae', 'stroke-width': 1 }, svg);
    txt(svg, x + i * cw + 10, y + h / 2 - 2, c[0], { size: 9.5, anchor: 'start', fill: '#6b7280' });
    txt(svg, x + i * cw + 10, y + h / 2 + 13, c[1], { size: 12, weight: 600, anchor: 'start', fill: '#111827' });
  });
}

function buildSheetSVG(mode, opts) {
  opts = opts || {};
  var P = state.project;
  var gm = mode || state.exportGender || 'both';
  var style = opts.style || 'full';
  var faces = opts.faces || state.viewFaces || { male: 'front', female: 'front' };
  var mini = style === 'mini';
  var M = mini ? 28 : 46, titleH = mini ? 60 : 96, gap = mini ? 10 : 16;
  var tbW = 430, tbH = 156;
  var cards = state.connectors.map(function (c) { return buildCardSVG(c, gm, { faces: faces, style: style }); });
  var contentW = Math.max.apply(null, [mini ? 420 : 1000].concat(cards.map(function (c) { return c.w; })));
  var hasRj = state.connectors.some(function (c) { return c.kind === 'rj45'; });
  var allRj = state.connectors.length > 0 && state.connectors.every(function (c) { return c.kind === 'rj45'; });

  /* 颜色图例布局（仅完整版） */
  var items = [], legendAvail = 0, legendH = 0;
  if (style === 'full') {
    var codes = usedColors();
    items = codes.map(function (code) {
      var c = COLOR_MAP[code];
      return { name: c.name, hex: c.hex, w: 18 + 6 + estTextWidth(c.name, 12) + 22 };
    });
    legendAvail = contentW - tbW - 30;
    var rows2 = 0, lx = 0;
    items.forEach(function (it) {
      if (lx + it.w > legendAvail && lx > 0) { rows2++; lx = 0; }
      lx += it.w;
    });
    if (items.length) rows2++;
    legendH = items.length ? (rows2 * 26 + 32) : 0;
  }

  var cardsH = cards.reduce(function (s, c) { return s + c.h + gap; }, 0);
  var W = contentW + M * 2;
  var H = M + titleH + cardsH + legendH + (style === 'full' ? tbH : 34) + M + 8;
  var svg = document.createElementNS(SVGNS, 'svg');

  /* 图框 + 标题 */
  el('rect', { x: 16, y: 16, width: W - 32, height: H - 32, fill: '#ffffff', stroke: '#37474f', 'stroke-width': 2 }, svg);
  txt(svg, M, M + (mini ? 26 : 34),
    allRj ? '网线 / 水晶头 线序配置图'
      : (hasRj ? '连接器 针脚 / 线序配置图' : '航空插头 / DB 接口 针脚功能配置图'),
    { size: mini ? 16 : 24, weight: 700, anchor: 'start', fill: '#111827' });
  txt(svg, M, M + (mini ? 46 : 62),
    '项目: ' + (P.name || '—') + '    编号: ' + (allRj
      ? '水晶头与网口插合面互为镜像，1 号朝向见各视图标注；IDC 压接 / 110 打线，均免焊'
      : (hasRj
        ? '公头插合面顺序见型号说明行，母头/接线面左右镜像对应；网线接线面 1 号朝向见视图标注'
        : '公头插合面顺序见型号说明行，母头/接线面左右镜像对应')) +
    '    视图: ' + modeTag(gm) + ' · ' + faceSummaryTag(faces, gm, allRj ? 'rj45' : undefined) +
    '    版式: ' + styleTag(style) + '    单位: 示意，以实物丝印为准',
    { size: mini ? 10.5 : 13, anchor: 'start', fill: '#4b5563' });

  /* 连接器卡片 */
  var cy = M + titleH;
  cards.forEach(function (card) {
    var g = el('g', { transform: 'translate(' + M + ',' + cy + ')' }, svg);
    g.appendChild(card.g);
    cy += card.h + gap;
  });

  /* 颜色图例 */
  if (items.length) {
    var ly0 = cy + 6;
    txt(svg, M, ly0 + 16, '针脚颜色图例', { size: 12, weight: 700, anchor: 'start', fill: '#37474f' });
    var x = M + 96, yy = ly0 + 8;
    items.forEach(function (it) {
      if (x + it.w > M + legendAvail) { x = M + 96; yy += 26; }
      el('rect', { x: x, y: yy, width: 16, height: 16, rx: 3, fill: it.hex, stroke: '#455a64', 'stroke-width': 1 }, svg);
      txt(svg, x + 22, yy + 13, it.name, { size: 12, anchor: 'start', fill: '#1f2937' });
      x += it.w;
    });
  }

  /* 标题栏：完整版用完整标题栏，其余版式用一行简栏 */
  if (style === 'full') drawTitleBlock(svg, W - M - tbW, H - M - tbH, tbW, tbH, P);
  else drawTitleStrip(svg, M, H - M - 34, Math.min(W - M * 2, contentW), 34, P);

  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  return svg;
}

/* 单连接器独立出图（带白底衬边） */
function buildStandaloneSVG(conn, mode, opts) {
  opts = opts || {};
  var card = buildCardSVG(conn, mode || state.exportGender || 'both', {
    faces: opts.faces || state.viewFaces || { male: 'front', female: 'front' },
    style: opts.style || 'full'
  });
  var pad = opts.style === 'mini' ? 16 : 26;
  var W = card.w + pad * 2, H = card.h + pad * 2;
  var svg = document.createElementNS(SVGNS, 'svg');
  el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff' }, svg);
  var g = el('g', { transform: 'translate(' + pad + ',' + pad + ')' }, svg);
  g.appendChild(card.g);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  return svg;
}

/* ---------------- 导出 ---------------- */
function serializeSVG(svg) {
  var clone = svg.cloneNode(true);
  clone.removeAttribute('style');
  clone.removeAttribute('class');
  clone.setAttribute('xmlns', SVGNS);
  var vb = svg.viewBox.baseVal;
  if (!clone.getAttribute('width')) clone.setAttribute('width', vb.width);
  if (!clone.getAttribute('height')) clone.setAttribute('height', vb.height);
  return new XMLSerializer().serializeToString(clone);
}

function svgToDataUrl(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(serializeSVG(svg));
}

function svgToPngBlob(svg, scale) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.onload = function () {
      try {
        var vb = svg.viewBox.baseVal;
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vb.width * scale));
        canvas.height = Math.max(1, Math.round(vb.height * scale));
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
      } catch (e) { reject(e); }
    };
    img.onerror = function () { reject(new Error('SVG 渲染失败')); };
    img.src = svgToDataUrl(svg);
  });
}

function downloadBlob(blob, filename) {
  var a = document.createElement('a');
  var url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
}

/* 当前导出选项：预览条的视图范围/焊面 + 弹窗的版式/倍率 */
function currentExportOpts() {
  return {
    mode: state.exportGender || 'both',
    faces: state.viewFaces || { male: 'front', female: 'front' },
    style: state.exportStyle || 'full',
    scale: state.exportScale || 2
  };
}

/* 按范围构建 SVG：scope='sheet' 整页图纸 / 'conn' 当前连接器 */
function buildExportSVG(scope, opts) {
  if (scope === 'conn') {
    var conn = getSel();
    if (!conn) return null;
    return buildStandaloneSVG(conn, opts.mode, opts);
  }
  return buildSheetSVG(opts.mode, opts);
}

/* 导出文件名基础部分 */
function exportBaseName(scope) {
  if (scope === 'conn') {
    var conn = getSel();
    return conn ? (conn.label + '_' + resolveSpec(conn).title + '_针脚图') : 'connector';
  }
  return (state.project.no || 'aviconn') + '_针脚配置图';
}

/* 统一导出入口：fmt = png | svg | csv | copy | print；scope = sheet | conn */
function doExport(fmt, scope, opts) {
  if (!state.connectors.length) { toast('请先新增连接器'); return; }
  if (scope === 'conn' && !getSel()) { toast('请先选择连接器'); return; }
  if (fmt === 'csv') { exportCSV(scope); return; }
  var svg = buildExportSVG(scope, opts);
  if (!svg) { toast('没有可导出的内容'); return; }
  var base = exportBaseName(scope);
  var tag = modeTag(opts.mode) + ' · ' + styleTag(opts.style);
  if (fmt === 'svg') {
    var blob = new Blob([serializeSVG(svg)], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, exportFileName(base, opts.mode, '.svg', opts.style));
    toast('已导出 SVG（' + tag + '）');
  } else if (fmt === 'png') {
    svgToPngBlob(svg, opts.scale).then(function (blob2) {
      downloadBlob(blob2, exportFileName(base, opts.mode, '.png', opts.style));
      toast('已导出 PNG（' + opts.scale + 'x · ' + tag + '）');
    }).catch(function (e) { toast('导出失败: ' + e.message); });
  } else if (fmt === 'copy') {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      toast('当前浏览器不支持复制图片，请使用导出 PNG');
      return;
    }
    svgToPngBlob(svg, 2).then(function (blob2) {
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob2 })]);
    }).then(function () {
      toast('已复制到剪贴板（2x PNG · ' + tag + '）');
    }).catch(function () { toast('复制失败，请使用导出 PNG'); });
  } else if (fmt === 'print') {
    printSVG(svg);
  }
}

/* 导出 CSV：scope='sheet' 全部连接器 / 'conn' 当前连接器；遵循「显示未定义针脚」开关 */
function exportCSV(scope) {
  var conns = (scope === 'conn' ? [getSel()] : state.connectors.slice()).filter(Boolean);
  if (!conns.length) { toast('没有可导出的连接器'); return; }
  var text = pinsToCSV(conns, state.showUndefined !== false);
  downloadBlob(new Blob([text], { type: 'text/csv;charset=utf-8' }),
    sanitizeName(exportBaseName(scope)) + '.csv');
  toast('已导出 CSV（' + (scope === 'conn' ? getSel().label : state.connectors.length + ' 个连接器') + '）');
}

/* 打印：新开窗口放入 SVG 后调用打印 */
function printSVG(svg) {
  var w = window.open('', '_blank');
  if (!w) { toast('浏览器拦截了打印窗口'); return; }
  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>针脚功能配置图</title>' +
    '<style>body{margin:0}svg{display:block;width:100%;height:auto}@page{size:auto;margin:8mm}</style></head><body>' +
    serializeSVG(svg) + '</body></html>');
  w.document.close();
  setTimeout(function () { w.print(); }, 500);
}

/* ---------------- 导出选项弹窗 ---------------- */
var exportScope = 'sheet';

function openExportDialog(scope) {
  exportScope = scope || 'sheet';
  var st = currentExportOpts();
  /* 范围单选 */
  Array.prototype.forEach.call(document.querySelectorAll('input[name="exScope"]'), function (r) {
    r.checked = (r.value === exportScope);
  });
  document.getElementById('exStyle').value = st.style;
  document.getElementById('exScale').value = String(st.scale);
  var hu = document.getElementById('exHideUndef');
  if (hu) hu.checked = state.showUndefined !== false;
  var leadsChk = document.getElementById('exLeads');
  if (leadsChk) leadsChk.checked = state.showLeads !== false;
  updateExportSummary();
  document.getElementById('exportMask').classList.remove('hidden');
}

function closeExportDialog() {
  document.getElementById('exportMask').classList.add('hidden');
}

function updateExportSummary() {
  var st = currentExportOpts();
  var conn = getSel();
  var scopeTxt = exportScope === 'conn'
    ? ('当前连接器：' + (conn ? (conn.label + ' · ' + resolveSpec(conn).title) : '未选择'))
    : '整页图纸（' + state.connectors.length + ' 个连接器）';
  document.getElementById('exSummary').textContent =
    scopeTxt + '　|　视图: ' + modeTag(st.mode) + ' · ' + faceSummaryTag(st.faces, st.mode) +
    '（在预览条调整，实时生效）';
}

/* 弹窗内点击格式按钮：先应用版式/倍率/范围，再导出 */
function exportFromDialog(fmt) {
  var style = document.getElementById('exStyle').value;
  var scale = parseInt(document.getElementById('exScale').value, 10) || 2;
  state.exportStyle = style;
  state.exportScale = scale;
  saveStateDebounced();
  doExport(fmt, exportScope, currentExportOpts());
  closeExportDialog();
}

function saveJSON() {
  var data = JSON.stringify({
    app: 'aviconn-tool', version: 5, project: state.project, connectors: state.connectors,
    exportGender: state.exportGender, viewFaces: state.viewFaces,
    exportStyle: state.exportStyle, exportScale: state.exportScale,
    showUndefined: state.showUndefined,
    customFunctions: state.customFunctions, customPresets: state.customPresets
  }, null, 2);
  downloadBlob(new Blob([data], { type: 'application/json' }),
    sanitizeName((state.project.no || 'aviconn') + '_针脚配置') + '.json');
  toast('配置已保存为 JSON');
}

function openJSON(file) {
  var r = new FileReader();
  r.onload = function () {
    try {
      var d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.connectors)) throw new Error('bad format');
      var s = defaultState();
      s.project = Object.assign(s.project, d.project || {});
      s.exportGender = (d.exportGender === 'male' || d.exportGender === 'female') ? d.exportGender : 'both';
      s.viewFaces = normalizeViewFaces(d.viewFaces);
      s.exportStyle = EXPORT_STYLES.some(function (x) { return x.id === d.exportStyle; }) ? d.exportStyle : 'full';
      s.exportScale = (d.exportScale === 1 || d.exportScale === 3) ? d.exportScale : 2;
      s.showUndefined = d.showUndefined !== false;
      s.showLeads = d.showLeads !== false;
      s.customFunctions = normalizeCustomFunctions(d.customFunctions);
      s.customPresets = normalizeCustomPresets(d.customPresets);
      var imported = connectorsFrom(d.connectors);
      if (!imported.connectors.length) throw new Error('no connector');
      s.connectors = imported.connectors;
      s.selected = s.connectors[0].id;
      state = s;
      undoStack = []; redoStack = []; pendingSnap = dataSnapshot(); lastSnapAt = 0;
      renderAll();
      saveState();
      var note = [];
      if (typeof d.version === 'number' && d.version > 5) note.push('文件版本 v' + d.version + ' 高于本工具，未识别的字段已忽略');
      if (imported.skipped) note.push('跳过 ' + imported.skipped + ' 条无法识别的记录');
      toast('已加载 ' + s.connectors.length + ' 个连接器' + (note.length ? '（' + note.join('；') + '）' : ''));
    } catch (e) {
      toast('文件格式不正确');
    }
  };
  r.readAsText(file);
}

/* ---------------- UI 渲染 ---------------- */
var renderQueued = false;
function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(function () {
    renderQueued = false;
    renderSheet();
  });
}

/* 提示条：canUndo 时右侧带「撤销」按钮，点击即回退紧接的那一步改动。
   只有真正改了数据才传 true（否则会误按上一层撤销记录）。 */
function toast(msg, canUndo) {
  var t = document.getElementById('toast');
  t.replaceChildren();
  var span = document.createElement('span');
  span.textContent = msg;
  t.appendChild(span);
  t.classList.toggle('can-undo', !!canUndo);
  if (canUndo) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'toastUndo';
    btn.textContent = '撤销';
    btn.addEventListener('click', function () {
      t.classList.remove('show');
      doUndo();
    });
    t.appendChild(btn);
  }
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(function () { t.classList.remove('show'); }, canUndo ? 6000 : 2400);
  /* 鼠标停在提示条上时暂停倒计时，免得伸手点「撤销」时它先消失 */
  t.onmouseenter = function () { if (canUndo) clearTimeout(t._timer); };
  t.onmouseleave = function () {
    if (!canUndo) return;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  };
}

function renderConnList() {
  var host = document.getElementById('connList');
  var box = document.getElementById('connFilter');
  /* 反向同步：整体替换 state（导入/恢复示例）时不让输入框留着旧关键词；
     仅在文本不同时写值，避免打字过程中光标跳到末尾 */
  if (box && box.value !== state.connFilter) box.value = state.connFilter;
  var shown = visibleConns(state.connectors, state.connFilter);
  var terms = connFilterTerms(state.connFilter).length > 0;
  var cnt = document.getElementById('connCount');
  if (cnt) {
    var selHidden = terms && !shown.some(function (c) { return c.id === state.selected; });
    cnt.textContent = state.connectors.length
      ? shown.length + ' / ' + state.connectors.length + ' 个' + (selHidden ? '（当前不在结果内）' : '')
      : '';
  }
  host.replaceChildren();
  if (!shown.length) {
    if (terms) {
      var tip = document.createElement('div');
      tip.className = 'conn-empty';
      tip.textContent = '筛选「' + String(state.connFilter).trim() + '」没有匹配到任何连接器，清空筛选框（或按 Esc）可全部显示。';
      host.appendChild(tip);
    }
    return;
  }
  shown.forEach(function (c) {
    var spec = resolveSpec(c);
    var div = document.createElement('div');
    div.className = 'conn-item' + (c.id === state.selected ? ' active' : '');
    div.dataset.id = c.id;
    var t = document.createElement('div');
    t.className = 't';
    t.textContent = c.label + ' · ' + spec.title;
    var s2 = document.createElement('div');
    s2.className = 's';
    s2.textContent = c.pins.length + (c.kind === 'rj45' ? ' 触点' : '芯') + ' · ' +
      genderShort(c.gender, c.kind) +
      (c.kind === 'rj45' ? ' · ' + rj45StdText(c.pins) : '') +
      (c.desc ? ' · ' + c.desc : '');
    var mate = mateOfConn(state.connectors, c);
    if (mate) s2.textContent += ' · ⇄ ' + (mate.label || '(空位号)');
    div.appendChild(t);
    div.appendChild(s2);
    div.addEventListener('click', function () {
      state.selected = c.id;
      state.selectedPin = 0;
      renderAll();
    });
    host.appendChild(div);
  });
}

/* 以代码方式改筛选关键词（Esc 清空、新增后自动放行）；输入框文本由 renderConnList 同步 */
function setConnFilter(v) {
  state.connFilter = v || '';
  renderConnList();
}

function renderConnEditor() {
  var host = document.getElementById('connEditor');
  host.replaceChildren();
  var conn = getSel();
  if (!conn) return;

  var spec = resolveSpec(conn);
  var h = '';
  h += '<div class="sec">连接器设置</div>';
  h += '<div class="row"><label>位号</label><input type="text" id="ceLabel" class="grow" value="' + escAttr(conn.label) + '"></div>';
  h += '<div class="row"><label>型号</label><select id="ceModel" class="grow">';
  h += '<optgroup label="圆形航空插 (GX 系列)">';
  CIRCLE_LIB.forEach(function (m) {
    h += '<option value="' + m.id + '"' + (conn.kind === 'circle' && conn.model === m.id ? ' selected' : '') + '>' + m.id + '（' + m.pins + '芯 · ' + ringsDesc(m.rings) + '）</option>';
  });
  h += '</optgroup><optgroup label="D-Sub (DB / HD)">';
  DB_LIB.forEach(function (m) {
    h += '<option value="' + m.id + '"' + (conn.kind === 'db' && conn.model === m.id ? ' selected' : '') + '>' + dbLabel(m) + '</option>';
  });
  h += '</optgroup><optgroup label="网口 / 水晶头">';
  RJ45_LIB.forEach(function (m) {
    h += '<option value="' + m.id + '"' + (conn.kind === 'rj45' ? ' selected' : '') + '>' + m.id + '（' + m.pins + ' 触点 · 水晶头 / 网口模块）</option>';
  });
  h += '</optgroup><optgroup label="自定义">';
  h += '<option value="CUSTOM_CIRCLE"' + (conn.model === 'CUSTOM' && conn.kind === 'circle' ? ' selected' : '') + '>自定义圆形…</option>';
  h += '<option value="CUSTOM_DB"' + (conn.model === 'CUSTOM' && conn.kind === 'db' ? ' selected' : '') + '>自定义 D-Sub…</option>';
  h += '<option value="CUSTOM_RECT"' + (conn.kind === 'rect' ? ' selected' : '') + '>自定义矩形…</option>';
  h += '</optgroup></select></div>';

  /* 自定义参数（仅自定义型号显示） */
  if (conn.model === 'CUSTOM' || conn.kind === 'rect') {
    if (conn.kind === 'circle') {
      h += '<div class="row"><label>芯数</label><input type="text" id="ceCPins" class="grow" value="' + (conn.cPins || 4) + '"></div>';
    } else if (conn.kind === 'db') {
      h += '<div class="row"><label>每行针数</label><input type="text" id="ceCRows" class="grow" value="' + escAttr(conn.cRows || '5,4') + '" placeholder="如 5,4 或 9,8,9"></div>';
    } else {
      h += '<div class="row"><label>列 × 行</label><input type="text" id="ceCCols" style="width:54px" value="' + (conn.cCols || 3) + '"> × ' +
        '<input type="text" id="ceCRowsN" style="width:54px" value="' + (conn.cRowsN || 3) + '"></div>';
    }
  }

  /* 针脚排布（圆形）：默认按目录规律；个别厂家把同芯数做成单环或双环，可在此覆盖 */
  if (conn.kind === 'circle') {
    h += '<div class="row"><label>针脚排布</label><select id="ceRingMode" class="grow" title="各厂家同芯数的接触件排布可能不同：默认按目录规律（≤5 芯单环、6~9 芯环+中心针、10 芯以上双环），可改为单环平铺、外环+中心针或双环密排">';
    RING_MODES.forEach(function (r) {
      var na = r.id === 'double' && spec.pins <= 8;
      h += '<option value="' + r.id + '"' + ((conn.ringMode || '') === r.id ? ' selected' : '') +
        (na ? ' disabled title="双环排布需 9 芯以上"' : '') + '>' +
        r.label + '（' + ringsDesc(circleRings(spec.pins, r.id)) + '）</option>';
    });
    h += '</select></div>';
  }
  if (conn.kind !== 'rect') {
    h += '<div class="row"><span class="hint grow">' + specLine(spec) + '</span></div>';
  }
  var isRj = conn.kind === 'rj45';
  if (isRj) {
    h += '<div class="row"><label>线序</label>' +
      '<button class="btn" id="ce568B" title="T568B：橙白·橙·绿白·蓝·蓝白·绿·棕白·棕（国内最常用）。只改 8 个触点的线色，功能名与备注保留">套用 T568B</button>' +
      '<button class="btn" id="ce568A" title="T568A：绿白·绿·橙白·蓝·蓝白·橙·棕白·棕。只改 8 个触点的线色，功能名与备注保留">套用 T568A</button>' +
      '<span class="hint grow">当前：' + rj45StdText(conn.pins) + '</span></div>';
  }

  h += '<div class="row"><label>' + (isRj ? '公 / 母' : '针 / 孔') + '</label>' +
    '<label style="width:auto"><input type="radio" name="ceGender" value="male"' + (conn.gender === 'male' ? ' checked' : '') + '> ' +
    (isRj ? '水晶头（公）' : '针头（公）') + '</label>' +
    '<label style="width:auto;margin-left:10px"><input type="radio" name="ceGender" value="female"' + (conn.gender === 'female' ? ' checked' : '') + '> ' +
    (isRj ? '网口模块（母）' : '孔座（母）') + '</label></div>';
  /* 编号方向（圆形）：部分厂家顺时针、部分逆时针，以规格书为准 */
  if (conn.kind === 'circle') {
    h += '<div class="row"><label>编号方向</label><select id="ceCWDir" class="grow" title="圆形航空插头编号方向，各厂家略有差异，以实物规格书为准">' +
      '<option value="1"' + (conn.cwDir !== -1 ? ' selected' : '') + '>顺时针（1 号在正上方）</option>' +
      '<option value="-1"' + (conn.cwDir === -1 ? ' selected' : '') + '>逆时针</option></select></div>';
  }
  h += '<div class="row"><label>母座编号</label>' +
    '<label style="width:auto"><input type="checkbox" id="ceFemaleMirror"' +
    (conn.femaleMirror !== false ? ' checked' : '') +
    ' title="默认镜像：母头针孔面编号与公头左右对应，保证对接时 n↔n；个别厂家母座同向编号时取消勾选">' +
    ' 镜像对应（公母对接 n↔n）</label></div>';
  var mateNow = mateOfConn(state.connectors, conn);
  h += '<div class="row"><label>对接对象</label><select id="ceMate" class="grow" title="该连接器实际插在哪一端上；选择后右栏「配置校验」按 公n↔母n 逐针对照两端的功能名、线号与线色，并可导出对接对照表">' +
    '<option value=""' + (mateNow ? '' : ' selected') + '>未指定</option>';
  state.connectors.forEach(function (c) {
    if (c.id === conn.id) return;
    h += '<option value="' + c.id + '"' + (mateNow && mateNow.id === c.id ? ' selected' : '') + '>' +
      escAttr(c.label || '(空位号)') + ' · ' + escAttr(resolveSpec(c).title) + ' · ' + genderShort(c.gender, c.kind) +
      (c.mateId === conn.id && conn.mateId !== c.id ? '（由对端指定）' : '') + '</option>';
  });
  h += '</select></div>';
  h += '<div class="row"><label>用途</label><input type="text" id="ceDesc" class="grow" value="' + escAttr(conn.desc) + '" placeholder="如：伺服电机编码器 / RS-232 通信"></div>';
  h += '<div class="row" style="flex-wrap:wrap;gap:5px">' +
    '<button class="btn" id="ceDup">复制</button>' +
    '<button class="btn" id="cePair" title="复制当前连接器并将针/孔取反，用于生成配套对接的公/母对">配对</button>' +
    '<button class="btn" id="ceSync" title="把本端的功能 / 颜色 / 线号按 公n↔母n 覆盖到「对接对象」（备注保留对端原样），可撤销">同步到对端</button>' +
    '<button class="btn" id="ceUp">上移</button>' +
    '<button class="btn" id="ceDown">下移</button>' +
    '<button class="btn" id="cePng">导出本图</button>' +
    '<button class="btn btn-danger" id="ceDel" style="margin-left:auto">删除</button></div>';
  host.innerHTML = h;

  /* ---- 事件绑定 ---- */
  function q(id) { return host.querySelector('#' + id); }
  q('ceLabel').addEventListener('input', function () {
    conn.label = this.value;
    renderConnList();
    scheduleRender();
    saveStateDebounced();
  });
  q('ceDesc').addEventListener('input', function () {
    conn.desc = this.value;
    scheduleRender();
    saveStateDebounced();
  });
  q('ceMate').addEventListener('change', function () {
    var prev = mateOfConn(state.connectors, conn);
    conn.mateId = this.value;
    if (!this.value && prev) prev.mateId = prev.mateId === conn.id ? '' : prev.mateId;
    var other = findConn(state.connectors, this.value);
    renderAll(); saveStateDebounced();
    toast(other ? ('已建立对接：' + conn.label + ' ↔ ' + (other.label || '(空位号)'))
      : (prev ? ('已取消对接：' + conn.label + ' ↔ ' + (prev.label || '(空位号)')) : '已取消对接对象'));
  });
  q('ceModel').addEventListener('change', function () {
    var v = this.value;
    if (v === 'CUSTOM_CIRCLE') { conn.kind = 'circle'; conn.model = 'CUSTOM'; conn.cPins = conn.cPins || 4; }
    else if (v === 'CUSTOM_DB') { conn.kind = 'db'; conn.model = 'CUSTOM'; conn.cRows = conn.cRows || '5,4'; }
    else if (v === 'CUSTOM_RECT') { conn.kind = 'rect'; conn.model = 'CUSTOM'; conn.cCols = conn.cCols || 3; conn.cRowsN = conn.cRowsN || 3; }
    else if (v === 'RJ45') { conn.kind = 'rj45'; conn.model = 'RJ45'; }
    else if (v.indexOf('DB') === 0 || v.indexOf('HD') === 0) { conn.kind = 'db'; conn.model = v; }
    else { conn.kind = 'circle'; conn.model = v; }
    syncPins(conn);
    renderAll();
    saveStateDebounced();
  });
  if (q('ce568B')) q('ce568B').addEventListener('click', function () { rj45OrderTo(conn, 'B'); });
  if (q('ce568A')) q('ce568A').addEventListener('click', function () { rj45OrderTo(conn, 'A'); });
  if (q('ceCPins')) {
    q('ceCPins').addEventListener('change', function () {
      conn.cPins = clamp(parseInt(this.value, 10) || 4, 1, 24);
      syncPins(conn); renderAll(); saveStateDebounced();
    });
  }
  if (q('ceRingMode')) {
    q('ceRingMode').addEventListener('change', function () {
      conn.ringMode = this.value; renderAll(); saveStateDebounced();
    });
  }
  if (q('ceCRows')) {
    q('ceCRows').addEventListener('change', function () {
      conn.cRows = this.value.trim() || '5,4';
      syncPins(conn); renderAll(); saveStateDebounced();
    });
  }
  if (q('ceCCols')) {
    q('ceCCols').addEventListener('change', function () {
      conn.cCols = clamp(parseInt(this.value, 10) || 3, 1, 8);
      syncPins(conn); renderAll(); saveStateDebounced();
    });
  }
  if (q('ceCRowsN')) {
    q('ceCRowsN').addEventListener('change', function () {
      conn.cRowsN = clamp(parseInt(this.value, 10) || 3, 1, 8);
      syncPins(conn); renderAll(); saveStateDebounced();
    });
  }
  Array.prototype.forEach.call(host.querySelectorAll('input[name="ceGender"]'), function (r) {
    r.addEventListener('change', function () {
      conn.gender = this.value;
      renderAll(); saveStateDebounced();
    });
  });
  if (q('ceCWDir')) {
    q('ceCWDir').addEventListener('change', function () {
      conn.cwDir = parseInt(this.value, 10) === -1 ? -1 : 1;
      renderAll(); saveStateDebounced();
    });
  }
  if (q('ceFemaleMirror')) {
    q('ceFemaleMirror').addEventListener('change', function () {
      conn.femaleMirror = this.checked;
      renderAll(); saveStateDebounced();
    });
  }
  q('ceDup').addEventListener('click', function () {
    var copy = makeConn({
      label: nextLabel(), kind: conn.kind, model: conn.model, gender: conn.gender, desc: conn.desc,
      cPins: conn.cPins, ringMode: conn.ringMode, cRows: conn.cRows, cCols: conn.cCols, cRowsN: conn.cRowsN,
      cwDir: conn.cwDir, femaleMirror: conn.femaleMirror,
      pinsData: conn.pins.map(function (p) { return [p.name, p.color, p.wire, p.note]; })
    });
    state.connectors.splice(state.connectors.indexOf(conn) + 1, 0, copy);
    state.selected = copy.id;
    state.selectedPin = 0;
    state.selectedPins = [0];
    renderAll(); saveStateDebounced();
    toast('已复制为 ' + copy.label);
  });
  q('cePair').addEventListener('click', function () {
    var pg = conn.gender === 'male' ? 'female' : 'male';
    var copy = makeConn({
      label: nextLabel(), kind: conn.kind, model: conn.model, gender: pg, desc: conn.desc,
      cPins: conn.cPins, ringMode: conn.ringMode, cRows: conn.cRows, cCols: conn.cCols, cRowsN: conn.cRowsN,
      cwDir: conn.cwDir, femaleMirror: conn.femaleMirror,
      pinsData: conn.pins.map(function (p) { return [p.name, p.color, p.wire, p.note]; })
    });
    state.connectors.splice(state.connectors.indexOf(conn) + 1, 0, copy);
    conn.mateId = copy.id;
    copy.mateId = conn.id;
    state.selected = copy.id;
    state.selectedPin = 0;
    state.selectedPins = [0];
    renderAll(); saveStateDebounced();
    toast('已生成配对连接器 ' + copy.label + '（' + genderTag(pg, conn.kind) + '），并按 n↔n 建立对接');
  });
  q('ceUp').addEventListener('click', function () { moveConn(conn, -1); });
  q('ceDown').addEventListener('click', function () { moveConn(conn, 1); });
  q('ceSync').addEventListener('click', function () {
    var other = mateOfConn(state.connectors, conn);
    if (!other) { toast('先在「对接对象」里指定对端，再同步'); return; }
    var a = conn.label || '(空位号)', b = other.label || '(空位号)';
    var rj = conn.kind === 'rj45';
    if (!window.confirm('将把 ' + a + ' 的' + (rj ? '触点定义（功能 / 线色）' : '针脚定义（功能 / 颜色 / 线号）') +
      '按 n↔n 覆盖到对端 ' + b + '，备注保留对端原样。确定？')) return;
    breakUndoSegment();
    var st = syncPinsTo(conn.pins, other.pins);
    noteDataChange(true);
    renderAll(); saveStateDebounced();
    var unit = rj ? ' 个触点' : ' 针';
    var msg = st.changed
      ? ('已同步 ' + st.pins + unit + '到 ' + b + '（' + st.changed + unit + '有改动）')
      : ('对端 ' + b + ' 已与本端一致，无需改动');
    if (conn.pins.length !== other.pins.length) {
      msg += '；两端' + (rj ? '触点' : '芯') + '数不同（' + conn.pins.length + ' / ' + other.pins.length + '），只同步前 ' + st.pins + unit;
    }
    toast(msg, st.changed > 0);
  });
  q('cePng').addEventListener('click', function () { openExportDialog('conn'); });
  q('ceDel').addEventListener('click', function () {
    if (!window.confirm('确定删除连接器 ' + conn.label + '？')) return;
    breakUndoSegment();
    var i = state.connectors.indexOf(conn);
    state.connectors.splice(i, 1);
    state.connectors.forEach(function (c) { if (c.mateId === conn.id) c.mateId = ''; });
    state.selected = state.connectors.length ? state.connectors[Math.min(i, state.connectors.length - 1)].id : null;
    state.selectedPin = 0;
    renderAll(); saveStateDebounced();
    toast('已删除 ' + conn.label, changedSinceMark());
  });
}

/* 连接器设置里的一键线序：只改 8 个触点的线色，功能名 / 备注保留 */
function rj45OrderTo(conn, std) {
  breakUndoSegment();
  applyRJ45OrderColors(conn.pins, std);
  noteDataChange(true);
  renderAll();
  saveStateDebounced();
  toast('已套用 T568' + std + ' 线序（只改线色，功能名保留）', changedSinceMark());
}

function moveConn(conn, dir) {
  var i = state.connectors.indexOf(conn);
  var j = i + dir;
  if (j < 0 || j >= state.connectors.length) return;
  state.connectors.splice(i, 1);
  state.connectors.splice(j, 0, conn);
  renderAll(); saveStateDebounced();
}

/* ---------------- 批量处理弹窗 ---------------- */
function bulkScopeIndices() {
  var conn = getSel();
  if (!conn) return [];
  var scope = 'sel';
  Array.prototype.forEach.call(document.querySelectorAll('input[name="bkScope"]'), function (r) {
    if (r.checked) scope = r.value;
  });
  if (scope === 'all') {
    var all = [];
    for (var i = 0; i < conn.pins.length; i++) all.push(i);
    return all;
  }
  var sel = (state.selectedPins || []).filter(function (i) { return i >= 0 && i < conn.pins.length; });
  if (!sel.length && state.selectedPin < conn.pins.length) sel = [state.selectedPin];
  return sel;
}

function openBulkDialog() {
  var conn = getSel();
  if (!conn) { toast('请先选择连接器'); return; }
  var isRj = conn.kind === 'rj45';
  var selN = bulkScopeIndices().length;
  document.getElementById('bkTitle').textContent = isRj ? '批量处理触点' : '批量处理针脚';
  document.getElementById('bkScopeHint').textContent = isRj
    ? (selN ? ('当前选中 ' + selN + ' 个触点') : '未选中触点（将按全部处理）')
    : (selN ? ('当前选中 ' + selN + ' 针') : '未选中针脚（将按全部处理）');
  /* 网线没有逐根线号：线号生成 / 清空整行隐藏，避免误操作 */
  document.getElementById('bkWireRow').style.display = isRj ? 'none' : '';
  document.getElementById('bkClearWire').style.display = isRj ? 'none' : '';
  var bc = document.getElementById('bkColor');
  bc.innerHTML = colorOptions('');
  document.querySelector('input[name="bkScope"][value="' + (selN > 1 ? 'sel' : 'all') + '"]').checked = true;
  document.getElementById('bulkMask').classList.remove('hidden');
}

function closeBulkDialog() {
  document.getElementById('bulkMask').classList.add('hidden');
}

function bulkApply(fn) {
  var conn = getSel();
  if (!conn) return;
  var idx = bulkScopeIndices();
  if (!idx.length) { toast('没有可处理的针脚'); return; }
  breakUndoSegment();
  fn(conn, idx);
  renderPinPanel(); scheduleRender(); saveStateDebounced();
}

function initBulkDialog() {
  Array.prototype.forEach.call(document.querySelectorAll('input[name="bkScope"]'), function (r) {
    r.addEventListener('change', function () {
      var c = getSel();
      document.getElementById('bkScopeHint').textContent = '当前选中 ' + bulkScopeIndices().length +
        (c && c.kind === 'rj45' ? ' 个触点' : ' 针');
    });
  });
  document.getElementById('bkColorBtn').addEventListener('click', function () {
    var code = document.getElementById('bkColor').value;
    if (!code) { toast('请先选择颜色'); return; }
    var c = COLOR_MAP[code];
    bulkApply(function (conn, idx) {
      idx.forEach(function (i) { conn.pins[i].color = code; });
      toast('已上色 ' + c.name + '（' + idx.length + (conn.kind === 'rj45' ? ' 个触点' : ' 针') + '）', changedSinceMark());
    });
  });
  document.getElementById('bkWireBtn').addEventListener('click', function () {
    var start = document.getElementById('bkWire').value.trim();
    if (!start) { toast('请先填写起始线号'); return; }
    bulkApply(function (conn, idx) {
      var nos = genWireNos(start, idx.length);
      idx.forEach(function (i, k) { conn.pins[i].wire = nos[k]; });
      toast('已生成线号 ' + nos[0] + ' ~ ' + nos[nos.length - 1], changedSinceMark());
    });
  });
  document.getElementById('bkClearName').addEventListener('click', function () {
    bulkApply(function (conn, idx) {
      idx.forEach(function (i) { conn.pins[i].name = ''; });
      toast('已清空 ' + idx.length + (conn.kind === 'rj45' ? ' 个触点' : ' 针') + '功能名', changedSinceMark());
    });
  });
  document.getElementById('bkClearWire').addEventListener('click', function () {
    bulkApply(function (conn, idx) {
      idx.forEach(function (i) { conn.pins[i].wire = ''; });
      toast('已清空 ' + idx.length + ' 针线号', changedSinceMark());
    });
  });
  document.getElementById('bkClearColor').addEventListener('click', function () {
    bulkApply(function (conn, idx) {
      idx.forEach(function (i) { conn.pins[i].color = ''; });
      toast('已清空 ' + idx.length + (conn.kind === 'rj45' ? ' 个触点' : ' 针') + '颜色', changedSinceMark());
    });
  });
  document.getElementById('bkCancel').addEventListener('click', closeBulkDialog);
  document.getElementById('bulkMask').addEventListener('click', function (e) {
    if (e.target === this) closeBulkDialog();
  });
}

function colorOptions(sel) {
  var h = '<option value=""' + (sel ? '' : ' selected') + '>未指定</option>';
  COLORS.forEach(function (c) {
    h += '<option value="' + c.code + '"' + (sel === c.code ? ' selected' : '') + '>' + c.name + ' ' + c.code + '</option>';
  });
  return h;
}

/* ---------------- 图上针脚直接编辑器 ----------------
 * 点击预览图中的针脚形状（data-pin）打开；编辑当前连接器的某一针。
 * 右栏针脚表与预览图实时联动，蓝色高亮跟随当前编辑针脚。 */
var pinEdit = { connId: null, idx: 0 };

function connById(id) {
  for (var i = 0; i < state.connectors.length; i++) {
    if (state.connectors[i].id === id) return state.connectors[i];
  }
  return null;
}

function openPinEditor(connId, pinNo) {
  var conn = connById(connId);
  if (!conn) { toast('连接器不存在'); return; }
  var idx = pinNo - 1;
  if (!conn.pins[idx]) { toast('针脚不存在'); return; }
  /* 右栏跟随切换到该连接器，保持图 / 表 / 弹窗三处一致 */
  if (state.selected !== connId) {
    state.selected = connId;
    renderConnList();
    renderConnEditor();
  }
  state.selectedPin = idx;
  state.selectedPins = [idx];
  state.lastPinIdx = idx;
  pinEdit.connId = connId;
  pinEdit.idx = idx;
  fillPinEditor();
  renderPinPanel();
  highlightSelectedPin();
  document.getElementById('pinEditMask').classList.remove('hidden');
  setTimeout(function () {
    var nm = document.getElementById('peName');
    nm.focus();
    nm.select();
  }, 30);
}

function fillPinEditor() {
  var conn = connById(pinEdit.connId);
  if (!conn) return;
  var p = conn.pins[pinEdit.idx];
  if (!p) return;
  var spec = resolveSpec(conn);
  var isRj = conn.kind === 'rj45';
  document.getElementById('peTitle').textContent = (isRj ? '编辑触点 · ' : '编辑针脚 · ') + conn.label + ' ' + p.no + ' 号';
  document.getElementById('pePinInfo').textContent =
    conn.label + ' · ' + spec.title + ' · 第 ' + p.no + (isRj ? ' 个触点' : ' 针') + '（共 ' + conn.pins.length +
    (isRj ? ' 触点 · ' : ' 芯 · ') + genderTag(conn.gender, conn.kind) + '）';
  /* 网线：线对由线色派生，没有逐根线号；编辑器里换成线对提示 */
  document.getElementById('peWireRow').style.display = isRj ? 'none' : '';
  document.getElementById('pePairRow').style.display = isRj ? '' : 'none';
  if (isRj) {
    var pm = rj45PairOf(p.color);
    document.getElementById('pePair').textContent = pm
      ? ('P' + pm.pair.no + ' ' + pm.pair.name + ' · ' + (pm.part === 'tip' ? '白底彩条（tip）' : '实色（ring）'))
      : '选择线色后自动判定（蓝对 4/5、棕对 7/8、橙绿两对 1/2 与 3/6）';
  }
  document.getElementById('pePrev').textContent = isRj ? '← 上一触点' : '← 上一针';
  document.getElementById('peNext').textContent = isRj ? '下一触点 →' : '下一针 →';
  document.getElementById('pePrev').title = isRj ? '编辑上一个触点' : '编辑上一针';
  document.getElementById('peNext').title = isRj ? '编辑下一个触点' : '编辑下一针';
  document.getElementById('peClear').textContent = isRj ? '清除此触点' : '清除此针';
  document.getElementById('peClear').title = isRj ? '清空本触点的功能/线色/备注' : '清空本针的功能/颜色/线号/备注';
  /* 对端对照：按 公n↔母n 显示对接连接器同号针脚的定义与一致性判定 */
  var mEl = document.getElementById('peMate');
  var jumpBtn = document.getElementById('peMateJump');
  var mate = mateOfConn(state.connectors, conn);
  if (!mate) {
    mEl.textContent = conn.mateId ? '对接对象已不存在（原连接器被删除）' : '未指定对接对象（连接器设置 →「对接对象」）';
    mEl.className = 'hint grow';
    jumpBtn.style.display = 'none';
  } else {
    var r = mateRows(conn, mate)[pinEdit.idx] || {};
    var bad = !!r.judge && r.judge !== '一致';
    mEl.textContent = mate.label + ' 第 ' + r.no + (isRj ? ' 触点' : ' 针') + ' · ' + (r.bName || '（功能空）') +
      (isRj ? ' / ' + rj45PairText(mate.pins, r.no) : (r.bWire ? ' / ' + r.bWire : ' / 无号')) +
      (r.judge ? ' · ' + r.judge : '');
    mEl.className = 'hint grow ' + (bad ? 'mate-bad' : (r.judge === '一致' ? 'mate-ok' : ''));
    jumpBtn.style.display = '';
    jumpBtn.dataset.conn = mate.id;
    jumpBtn.dataset.no = r.no;
  }
  document.getElementById('peName').value = p.name || '';
  document.getElementById('peColor').innerHTML = colorOptions(p.color);
  document.getElementById('peWire').value = p.wire || '';
  document.getElementById('peNote').value = p.note || '';
  document.getElementById('peFnNames').innerHTML = fnNameOptions();
}

function closePinEditor() {
  document.getElementById('pinEditMask').classList.add('hidden');
}

/* 保存当前弹窗中的针脚配置；advance=true 时保存并跳到下一针继续录入 */
function pinEditorSave(advance) {
  var conn = connById(pinEdit.connId);
  if (!conn) { closePinEditor(); return; }
  var p = conn.pins[pinEdit.idx];
  if (!p) { closePinEditor(); return; }
  var u = conn.kind === 'rj45' ? ' 触点' : ' 针';
  var savedNo = p.no;
  p.name = document.getElementById('peName').value.trim();
  p.color = document.getElementById('peColor').value;
  p.wire = document.getElementById('peWire').value.trim();
  p.note = document.getElementById('peNote').value.trim();
  renderPinPanel();
  scheduleRender();
  saveStateDebounced();
  if (advance && pinEdit.idx + 1 < conn.pins.length) {
    pinEdit.idx++;
    state.selectedPin = pinEdit.idx;
    state.selectedPins = [pinEdit.idx];
    state.lastPinIdx = pinEdit.idx;
    fillPinEditor();
    renderPinPanel();
    highlightSelectedPin();
    toast('已保存 ' + conn.label + ' ' + savedNo + u + '，继续编辑 ' + (pinEdit.idx + 1) + ' 号');
    return;
  }
  closePinEditor();
  toast(advance ? ('已保存 ' + conn.label + ' ' + savedNo + u + '（已是最后一' + (u === ' 触点' ? '个触点' : '针') + '）')
    : ('已保存 ' + conn.label + ' ' + savedNo + u));
}

/* 清除此针（功能/颜色/线号/备注全部清空） */
function pinEditorClear() {
  var conn = connById(pinEdit.connId);
  if (!conn) return;
  var p = conn.pins[pinEdit.idx];
  if (!p) return;
  p.name = '';
  p.color = '';
  p.wire = '';
  p.note = '';
  renderPinPanel();
  scheduleRender();
  saveStateDebounced();
  fillPinEditor();
  toast('已清除 ' + conn.label + ' ' + p.no + (conn.kind === 'rj45' ? ' 号触点' : ' 号针'));
}

function pinEditorStep(delta) {
  var conn = connById(pinEdit.connId);
  if (!conn) return;
  var ni = pinEdit.idx + delta;
  var isRj = conn.kind === 'rj45';
  if (ni < 0 || ni >= conn.pins.length) {
    toast(isRj ? (delta < 0 ? '已是第一个触点' : '已是最后一个触点') : (delta < 0 ? '已是第一针' : '已是最后一针'));
    return;
  }
  pinEdit.idx = ni;
  state.selectedPin = ni;
  state.selectedPins = [ni];
  state.lastPinIdx = ni;
  fillPinEditor();
  renderPinPanel();
  highlightSelectedPin();
}

function initPinEditor() {
  document.getElementById('peSave').addEventListener('click', function () { pinEditorSave(false); });
  document.getElementById('peSaveNext').addEventListener('click', function () { pinEditorSave(true); });
  document.getElementById('peCancel').addEventListener('click', closePinEditor);
  document.getElementById('peClear').addEventListener('click', pinEditorClear);
  document.getElementById('pePrev').addEventListener('click', function () { pinEditorStep(-1); });
  document.getElementById('peNext').addEventListener('click', function () { pinEditorStep(1); });
  document.getElementById('peMateJump').addEventListener('click', function () {
    var id = this.dataset.conn;
    var no = parseInt(this.dataset.no, 10);
    if (!id || !no) return;
    pinEditorSave(false);        /* 当前弹窗内容先落盘，再跳到对端同号针 */
    openPinEditor(id, no);
  });
  document.getElementById('peSmart').addEventListener('click', function () {
    var conn = connById(pinEdit.connId);
    if (!conn) return;
    var nm = document.getElementById('peName').value.trim();
    var code = smartColorCode(nm);
    if (!code) { toast('功能名没有匹配到线色'); return; }
    document.getElementById('peColor').value = code;
    toast('已按「' + nm + '」匹配 ' + COLOR_MAP[code].name);
  });
  /* Enter 保存 / Esc 取消（焦点在输入框内时） */
  document.getElementById('pinEditMask').addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName ? e.target.tagName : '';
    if (e.key === 'Enter' && (tag === 'INPUT' || tag === 'SELECT')) {
      e.preventDefault();
      pinEditorSave(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closePinEditor();
    }
  });
  document.getElementById('pinEditMask').addEventListener('click', function (e) {
    if (e.target === this) closePinEditor();
  });
}

/* 自定义功能编辑中的条目 id（null 表示新增模式） */
var fnEditId = null;

/* 功能名自动补全选项（常用预设 + 自定义功能 + 自定义预设） */
function fnNameOptions() {
  var seen = {}, out = '';
  function add(n) {
    if (n && !seen[n]) { seen[n] = 1; out += '<option value="' + escAttr(n) + '">'; }
  }
  PIN_PRESETS.forEach(function (p) { (p.entries || []).forEach(function (e) { add(e.name); }); });
  state.customFunctions.forEach(function (f) { add(f.name); });
  state.customPresets.forEach(function (p) { p.entries.forEach(function (e) { add(e.name); }); });
  return out;
}

function pinHeadText(conn) {
  var spec = resolveSpec(conn);
  var multi = (state.selectedPins || []).length;
  var isRj = conn.kind === 'rj45';
  return conn.label + '（' + spec.title + ' · ' + conn.pins.length + (isRj ? ' 触点' : '芯') + ' · ' +
    genderShort(conn.gender, conn.kind) + '）' +
    (isRj ? ' · ' + rj45StdText(conn.pins) : '') +
    (state.selectedPin != null ? ' · 编辑第 ' + (state.selectedPin + 1) + (isRj ? ' 个触点' : ' 针') : '') +
    (multi > 1 ? ' · 已选 ' + multi + (isRj ? ' 个触点' : ' 针') : '');
}

/* 自定义功能 / 自定义预设面板（右栏） */
function renderFnPanel() {
  var host = document.getElementById('fnPanel');
  var conn = getSel();
  if (!conn) { host.replaceChildren(); return; }
  var h = '';
  /* 自定义功能库 */
  h += '<div class="sec" style="margin-top:10px">自定义功能</div>';
  h += '<div class="fn-add">' +
    '<input type="text" id="fnName" placeholder="功能名称，如：电机抱闸">' +
    '<select id="fnColor" title="默认颜色">' + colorOptions('') + '</select>' +
    '<input type="text" id="fnNote" placeholder="备注">' +
    '<button class="btn" id="fnAddBtn">添加</button></div>';
  h += '<div class="fn-list" id="fnList">';
  if (!state.customFunctions.length) {
    h += '<div class="fn-empty">还没有自定义功能；添加后点击条目即可填入选中的针脚</div>';
  }
  state.customFunctions.forEach(function (f) {
    var c = COLOR_MAP[f.color];
    h += '<div class="fn-item" data-id="' + f.id + '">' +
      '<span class="dot" style="background:' + (c ? c.hex : '#ffffff') + '"></span>' +
      '<span class="nm" title="点击填入选中的针脚">' + escAttr(f.name) + '</span>' +
      (f.note ? '<span class="nt">' + escAttr(f.note) + '</span>' : '') +
      '<button class="ed" title="编辑">改</button>' +
      '<button class="del" title="删除">删</button></div>';
  });
  h += '</div>';
  /* 自定义预设 */
  h += '<div class="sec" style="margin-top:10px">自定义预设</div>';
  h += '<div class="row"><button class="btn" id="cpSaveBtn" style="width:100%">将当前连接器存为预设</button></div>';
  h += '<div class="fn-list" id="cpList">';
  if (!state.customPresets.length) {
    h += '<div class="fn-empty">可把当前针脚定义（名称+颜色）存为预设，之后从上方「功能预设」下拉一键套用</div>';
  }
  state.customPresets.forEach(function (p) {
    h += '<div class="fn-item" data-id="' + p.id + '">' +
      '<span class="nm" title="点击套用到当前连接器">' + escAttr(p.label) + '（' + p.entries.length + ' 针）</span>' +
      '<button class="ap" title="套用">用</button>' +
      '<button class="del" title="删除">删</button></div>';
  });
  h += '</div>';
  host.innerHTML = h;

  var q = function (s) { return host.querySelector(s); };
  /* 添加 / 保存编辑 */
  q('#fnAddBtn').addEventListener('click', function () {
    var name = q('#fnName').value.trim();
    if (!name) { toast('请先填写功能名称'); return; }
    var color = q('#fnColor').value;
    var note = q('#fnNote').value.trim();
    if (fnEditId) {
      state.customFunctions.forEach(function (f) {
        if (f.id === fnEditId) { f.name = name; f.color = color; f.note = note; }
      });
      fnEditId = null;
      q('#fnAddBtn').textContent = '添加';
    } else {
      state.customFunctions.push({ id: uid('f'), name: name, color: color, note: note });
    }
    q('#fnName').value = ''; q('#fnColor').value = ''; q('#fnNote').value = '';
    renderPinPanel(); scheduleRender(); saveStateDebounced();
    toast('自定义功能已保存');
  });
  /* 自定义功能条目：点击名称填入选中针 / 编辑 / 删除 */
  Array.prototype.forEach.call(host.querySelectorAll('#fnList .fn-item'), function (item) {
    var id = item.dataset.id;
    var f = null;
    state.customFunctions.forEach(function (x) { if (x.id === id) f = x; });
    if (!f) return;
    item.querySelector('.nm').addEventListener('click', function () {
      var i = (state.selectedPin == null ? 0 : state.selectedPin);
      var p = conn.pins[i];
      if (!p) { toast('请先选择针脚'); return; }
      breakUndoSegment();
      p.name = f.name;
      if (f.color) p.color = f.color;
      if (f.note) p.note = f.note;
      renderPinPanel(); scheduleRender(); saveStateDebounced();
      toast('已填入 ' + conn.label + ' 第 ' + (i + 1) + ' 针：' + f.name, changedSinceMark());
    });
    item.querySelector('.ed').addEventListener('click', function () {
      fnEditId = f.id;
      q('#fnName').value = f.name;
      q('#fnColor').value = f.color || '';
      q('#fnNote').value = f.note || '';
      q('#fnAddBtn').textContent = '保存';
      q('#fnName').focus();
    });
    item.querySelector('.del').addEventListener('click', function () {
      state.customFunctions = state.customFunctions.filter(function (x) { return x.id !== f.id; });
      if (fnEditId === f.id) fnEditId = null;
      renderPinPanel(); saveStateDebounced();
      toast('已删除自定义功能');
    });
  });
  /* 自定义预设条目：套用 / 删除 */
  Array.prototype.forEach.call(host.querySelectorAll('#cpList .fn-item'), function (item) {
    var id = item.dataset.id;
    var p = null;
    state.customPresets.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;
    function apply() {
      breakUndoSegment();
      conn.pins.forEach(function (pin, i) {
        var e = p.entries[i];
        if (e) { pin.name = e.name; if (e.color) pin.color = e.color; }
      });
      renderPinPanel(); scheduleRender(); saveStateDebounced();
      toast('已套用预设：' + p.label, changedSinceMark());
    }
    item.querySelector('.nm').addEventListener('click', apply);
    item.querySelector('.ap').addEventListener('click', apply);
    item.querySelector('.del').addEventListener('click', function () {
      state.customPresets = state.customPresets.filter(function (x) { return x.id !== p.id; });
      renderPinPanel(); saveStateDebounced();
      toast('已删除自定义预设');
    });
  });
  /* 保存当前连接器为预设 */
  q('#cpSaveBtn').addEventListener('click', function () {
    var entries = conn.pins.map(function (pin) { return { name: pin.name, color: pin.color }; })
      .filter(function (e) { return e.name; });
    if (!entries.length) { toast('当前连接器还没有已定义功能的针脚'); return; }
    var label = window.prompt('预设名称：', conn.label + ' 针脚定义');
    if (label === null) return;
    label = label.trim() || (conn.label + ' 针脚定义');
    state.customPresets.push({ id: uid('p'), label: label, entries: entries });
    renderPinPanel(); saveStateDebounced();
    toast('已保存预设：' + label);
  });
}

/* ---------------- 配置校验面板 ---------------- */
var AUDIT_LEVEL_TEXT = { error: '错误', warn: '提示', info: '说明' };
var lastAudit = [];

function renderAudit() {
  var box = document.getElementById('auditBox');
  if (!box) return;
  var sum = document.getElementById('auditSum');
  var host = document.getElementById('auditList');
  var issues = auditIssues(state.connectors);
  var s = auditSummary(issues);
  lastAudit = issues;
  var parts = [];
  if (s.error) parts.push('<span class="n-err">' + s.error + ' 错误</span>');
  if (s.warn) parts.push('<span class="n-warn">' + s.warn + ' 提示</span>');
  if (s.info) parts.push('<span class="n-info">' + s.info + ' 说明</span>');
  if (!parts.length) parts.push('<span class="n-ok">无异常</span>');
  sum.innerHTML = '配置校验 · ' + parts.join(' · ');
  var h = '';
  issues.forEach(function (it, i) {
    var jumpable = !!it.connId && state.connectors.some(function (c) { return c.id === it.connId; });
    h += '<div class="audit-item ' + it.level + (jumpable ? ' jump' : '') + '"' +
      (jumpable ? ' data-i="' + i + '" title="点击跳到对应连接器与针脚"' : '') + '>' +
      '<span class="lv">' + AUDIT_LEVEL_TEXT[it.level] + '</span>' +
      '<span class="tx"><b>' + escAttr(it.title) + '</b>' +
      (it.detail ? '<div class="d">' + escAttr(it.detail) + '</div>' : '') + '</span></div>';
  });
  if (!issues.length) h = '<div class="audit-none">未发现问题：对接两端逐针一致，线号无冲突，针脚定义完整。</div>';
  host.innerHTML = h;
  var csvBtn = document.getElementById('auditCsv');
  if (csvBtn) csvBtn.disabled = !matedPairs(state.connectors).length;
  var cirBtn = document.getElementById('circuitCsv');
  if (cirBtn) {
    cirBtn.disabled = !state.connectors.some(function (c) {
      return (c.pins || []).some(function (p) { return String(p.wire || '').trim() !== ''; });
    });
  }
}

/* 从校验条目跳到出问题的连接器/针脚：必要时先放开筛选与「显示未定义针脚」开关，保证目标行可见 */
function jumpToIssue(it) {
  var conn = connById(it.connId);
  if (!conn) { toast('该连接器已不存在，校验已刷新'); renderAudit(); return; }
  var idx = (it.pinIdx == null ? 0 : clamp(it.pinIdx, 0, conn.pins.length - 1));
  state.selected = conn.id;
  state.selectedPin = idx;
  state.selectedPins = [idx];
  state.lastPinIdx = idx;
  var p = conn.pins[idx], relaxed = false;
  if (it.pinIdx != null && p) {
    if (!p.name && state.showUndefined === false) { state.showUndefined = true; relaxed = true; }
    if (!p.name && state.pinFilter === 'def') { state.pinFilter = 'all'; relaxed = true; }
    if (p.name && state.pinFilter === 'undef') { state.pinFilter = 'all'; relaxed = true; }
    if (state.pinSearch) { state.pinSearch = ''; relaxed = true; }
  }
  renderAll();
  if (relaxed) { saveStateDebounced(); toast('已放开筛选以显示目标针脚'); }
  var tr = document.querySelector('#pinTableWrap tr[data-i="' + idx + '"]');
  if (tr && tr.scrollIntoView) tr.scrollIntoView({ block: 'center' });
}

/* 对接对照表：每个对接对逐针一行，判定列指出两端是否一致 */
function exportMateCSV() {
  var pairs = matedPairs(state.connectors);
  if (!pairs.length) { toast('尚未指定对接对象：在连接器设置的「对接对象」中选择另一端'); return; }
  downloadBlob(new Blob([mateToCSV(state.connectors)], { type: 'text/csv;charset=utf-8' }),
    sanitizeName((state.project.no || 'aviconn') + '_对接对照表') + '.csv');
  toast('已导出 ' + pairs.length + ' 对对接的逐针对照表');
}

/* 回路清单（施工线表）：单端线（还没接到对端）单独报数，便于现场查漏 */
function exportCircuitCSV() {
  var rows = circuitRows(state.connectors);
  if (!rows.length) { toast('还没有线号：先在针脚表里填线号（可用「编号填充」或批量起始线号）'); return; }
  var single = rows.filter(function (r) { return r.ends.length === 1; }).length;
  downloadBlob(new Blob([circuitsToCSV(state.connectors)], { type: 'text/csv;charset=utf-8' }),
    sanitizeName((state.project.no || 'aviconn') + '_回路清单') + '.csv');
  toast('已导出 ' + rows.length + ' 根导线' + (single ? '，其中 ' + single + ' 根只有一端' : ''));
}

/* 键盘导航：Alt+↑ / Alt+↓ 在当前连接器的针脚间循环（编辑器打开时走编辑器跳转） */
function stepSelectedPin(delta) {
  var mask = document.getElementById('pinEditMask');
  if (mask && !mask.classList.contains('hidden')) { pinEditorStep(delta); return; }
  var conn = getSel();
  if (!conn || !conn.pins.length) return;
  var cur = state.selectedPin == null ? 0 : state.selectedPin;
  var idx = (cur + delta + conn.pins.length) % conn.pins.length;
  var wasInTable = document.activeElement && document.activeElement.closest &&
    document.activeElement.closest('#pinTableWrap');
  state.selectedPin = idx;
  state.selectedPins = [idx];
  state.lastPinIdx = idx;
  renderPinPanel();
  highlightSelectedPin();
  var tr = document.querySelector('#pinTableWrap tr[data-i="' + idx + '"]');
  if (!tr) { toast('该针脚被当前筛选或搜索隐藏（可把筛选改回「全部」并清空搜索）'); return; }
  if (tr.scrollIntoView) tr.scrollIntoView({ block: 'nearest' });
  if (wasInTable) {
    var inp = tr.querySelector('input[data-f="name"]');
    if (inp) inp.focus();
  }
}

/* 键盘导航：Alt+← / Alt+→ 在筛选后的连接器列表内循环切换 */
function stepConnector(delta) {
  var list = visibleConns(state.connectors, state.connFilter);
  var n = list.length;
  if (!n) return;
  var i = -1;
  list.forEach(function (c, ci) { if (c.id === state.selected) i = ci; });
  if (i < 0) {
    /* 当前选中项被筛选排除：从筛选结果的首/末项进入 */
    state.selected = list[delta > 0 ? 0 : n - 1].id;
  } else {
    if (n < 2) return;
    state.selected = list[(i + delta + n) % n].id;
  }
  state.selectedPin = 0;
  state.selectedPins = [0];
  state.lastPinIdx = 0;
  renderAll();
}

/* 从 Excel / WPS 复制的区域是「制表符分列、换行分行」的纯文本。
   粘贴时以焦点所在列为起点向右展开，以焦点所在行为起点向下填充。 */
var PASTE_FIELDS = ['name', 'color', 'wire', 'note'];
/* 网线表没有线号列（线对由线色派生），粘贴顺序随之缩短，否则会把备注写进线号字段 */
var RJ45_PASTE_FIELDS = ['name', 'color', 'note'];

function parsePasteGrid(text) {
  var t = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
  var lines = t.split('\n');
  /* Excel 复制整行会在末尾多一个换行；末尾的全空行不算针脚。
     只含制表符的行是「若干空格子」，要保留（用于清空字段）。 */
  while (lines.length) {
    var last = lines[lines.length - 1];
    if (last.indexOf('\t') >= 0 || last.trim() !== '') break;
    lines.pop();
  }
  if (!lines.length) return [];
  return lines.map(function (ln) {
    return ln.split('\t').map(function (cell) { return cell.trim(); });
  });
}

/* 线色识别：两字母代号（不分大小写）、中文色名（可带「色」）都认；
   返回 '' 表示清空颜色，返回 null 表示认不出、保留原值 */
function pasteColor(v) {
  var s = String(v == null ? '' : v).replace(/\s+/g, '');
  if (!s) return '';
  var up = s.toUpperCase();
  if (COLOR_MAP[up]) return up;
  if (s.length > 1 && s.charAt(s.length - 1) === '色') s = s.slice(0, -1);
  for (var i = 0; i < COLORS.length; i++) {
    if (COLORS[i].name === s) return COLORS[i].code;
  }
  return null;
}

/* 把粘贴网格写进 pins：短行缺的格子不覆盖原值，越过针脚末尾或最后一列即停。
   fields 默认按「功能→颜色→线号→备注」；网线表传 RJ45_PASTE_FIELDS（无总线号）。 */
function pasteIntoPins(pins, startIdx, startField, grid, fields) {
  var seq = fields || PASTE_FIELDS;
  var col0 = seq.indexOf(startField);
  if (!pins || !grid || !grid.length || col0 < 0) return { pins: 0, cells: 0 };
  var rows = 0, cells = 0;
  for (var r = 0; r < grid.length; r++) {
    var i = startIdx + r;
    if (i < 0 || i >= pins.length) break;
    rows++;
    for (var c = 0; c < grid[r].length; c++) {
      var f = seq[col0 + c];
      if (!f) break;
      if (f === 'color') {
        var code = pasteColor(grid[r][c]);
        if (code === null) continue;
        pins[i].color = code;
      } else {
        pins[i][f] = grid[r][c];
      }
      cells++;
    }
  }
  return { pins: rows, cells: cells };
}

/* 只重绘针脚表、不碰工具行：搜索框输入时表格跟着变，焦点仍留在搜索框 */
var pinSearchConn = null;   /* 搜索词跟随连接器：切换后清空，避免换了连接器整表空白 */

function renderPinTable() {
  var wrap = document.getElementById('pinTableWrap');
  var conn = getSel();
  if (!conn) { wrap.replaceChildren(); return; }
  /* 表格重建时清掉上一次悬停留在图上的高亮，避免「幽灵高亮」 */
  Array.prototype.forEach.call(document.querySelectorAll('#sheetHost [data-pin].pinhover'), function (sh) {
    sh.classList.remove('pinhover');
  });
  var hideUndef = state.showUndefined === false;
  var filter = state.pinFilter || 'all';
  var terms = pinSearchTerms(state.pinSearch);
  var rows = [];
  conn.pins.forEach(function (p, i) {
    if (hideUndef && !p.name) return;   /* 总开关优先：隐藏未定义针脚 */
    if (filter === 'def' && !p.name) return;
    if (filter === 'undef' && p.name) return;
    if (!pinMatches(p, terms)) return;
    rows.push(i);
  });
  var isRj = conn.kind === 'rj45';
  var h = '<datalist id="fnNames">' + fnNameOptions() + '</datalist>';
  h += '<table class="pins"><colgroup>' +
    '<col style="width:52px"><col><col style="width:104px"><col style="width:' + (isRj ? '88' : '78') + 'px"><col>' +
    '</colgroup><thead><tr><th>' + (isRj ? '触点' : '针脚') + '</th>' +
    '<th title="点中起点单元格后 Ctrl+V，可把 Excel / WPS 复制的整片区域按「功能→颜色→' + (isRj ? '' : '线号→') + '备注」向右、向下粘贴">功能</th>' +
    '<th>' + (isRj ? '线色' : '颜色') + '</th><th' + (isRj ? ' title="线对由线色自动判定，不需要手填；蓝对固定 4/5、棕对 7/8，橙绿两对在 T568A/B 下互换"' : '') + '>' +
    (isRj ? '线对' : '线号') + '</th><th>备注</th></tr></thead><tbody>';
  var dups = dupWireKeys(state.connectors);
  rows.forEach(function (i) {
    var p = conn.pins[i];
    var c = COLOR_MAP[p.color];
    var cls = [];
    if (i === state.selectedPin) cls.push('active');
    if ((state.selectedPins || []).indexOf(i) >= 0) cls.push('multi');
    var dupWire = p.wire && dups[normKey(p.wire)];
    h += '<tr data-i="' + i + '"' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + '>' +
      '<td class="no"><span class="dot" style="background:' + (c ? c.hex : '#ffffff') + '"></span>' + p.no + '</td>' +
      '<td><input list="fnNames" data-f="name" value="' + escAttr(p.name) + '" placeholder="功能名称"></td>' +
      '<td><select data-f="color">' + colorOptions(p.color) + '</select></td>';
    if (isRj) {
      var pm = rj45PairOf(p.color);
      h += '<td class="paircell" title="' + (pm
          ? (pm.pair.name + ' · ' + (pm.part === 'tip' ? '白底彩条（tip）' : '实色（ring）'))
          : '选择线色后自动判定线对') + '">' +
        (pm ? '<span class="pairchip" style="background:' + pm.pair.hex + '">P' + pm.pair.no + ' ' +
          pm.pair.short + (pm.part === 'tip' ? '·白' : '') + '</span>'
          : '<span class="pairchip none">—</span>') + '</td>';
    } else {
      h += '<td><input data-f="wire"' + (dupWire ? ' class="dup" title="该线号同时出现在另一条回路上，校验面板有明细"' : '') +
        ' value="' + escAttr(p.wire) + '" placeholder="线号"></td>';
    }
    h += '<td><input data-f="note" value="' + escAttr(p.note) + '" placeholder="备注"></td>' +
      '</tr>';
  });
  if (!rows.length) {
    var emptyMsg = '没有符合筛选条件的' + (isRj ? '触点' : '针脚');
    if (terms.length) {
      emptyMsg = '没有匹配「' + String(state.pinSearch || '').trim() + '」的' + (isRj ? '触点' : '针脚') + '，可清空搜索框或调整筛选';
    } else if (hideUndef && filter === 'undef') {
      emptyMsg = (isRj ? '未定义触点' : '未定义针脚') + '已被预览条「显示未定义针脚」开关隐藏，勾选后可查看';
    }
    h += '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:14px">' + emptyMsg + '</td></tr>';
  }
  h += '</tbody></table>';
  wrap.innerHTML = h;
  bindPinRowEvents();
}

/* 行内事件（点击选行 / 悬停联动）：每次表格重建后重新绑定 */
function bindPinRowEvents() {
  var wrap = document.getElementById('pinTableWrap');
  var head = document.getElementById('pinHead');
  var conn = getSel();
  if (!conn) return;
  Array.prototype.forEach.call(wrap.querySelectorAll('tr[data-i]'), function (tr) {
    var rowIdx = parseInt(tr.dataset.i, 10);
    tr.addEventListener('click', function (e) {
      var i = rowIdx;
      var onForm = e.target && e.target.closest && e.target.closest('input,select');
      if (!onForm && e.shiftKey && state.lastPinIdx != null) {
        var a = Math.min(i, state.lastPinIdx), b2 = Math.max(i, state.lastPinIdx);
        state.selectedPins = [];
        for (var k = a; k <= b2; k++) state.selectedPins.push(k);
      } else if (!onForm && (e.ctrlKey || e.metaKey)) {
        var idx = state.selectedPins.indexOf(i);
        if (idx >= 0) state.selectedPins.splice(idx, 1);
        else state.selectedPins.push(i);
        if (!state.selectedPins.length) state.selectedPins = [i];
      } else {
        state.selectedPins = [i];
      }
      state.selectedPin = i;
      state.lastPinIdx = i;
      Array.prototype.forEach.call(wrap.querySelectorAll('tr[data-i]'), function (r2) {
        var ri = parseInt(r2.dataset.i, 10);
        r2.classList.toggle('active', ri === state.selectedPin);
        r2.classList.toggle('multi', state.selectedPins.indexOf(ri) >= 0);
      });
      if (head) head.textContent = pinHeadText(conn);
      highlightSelectedPin();
    });
    tr.addEventListener('mouseenter', function () { hoverPinsInSheet(rowIdx, true); });
    tr.addEventListener('mouseleave', function () { hoverPinsInSheet(rowIdx, false); });
  });
}

function renderPinPanel() {
  var head = document.getElementById('pinHead');
  var tools = document.getElementById('pinTools');
  var wrap = document.getElementById('pinTableWrap');
  var conn = getSel();
  var secTitle = document.getElementById('pinSecTitle');
  if (!conn) {
    if (secTitle) secTitle.textContent = '针脚配置';
    head.textContent = '未选择连接器';
    tools.replaceChildren();
    wrap.replaceChildren();
    document.getElementById('fnPanel').replaceChildren();
    return;
  }
  if (secTitle) secTitle.textContent = conn.kind === 'rj45' ? '触点配置' : '针脚配置';
  var isRj = conn.kind === 'rj45';
  var pinWord = isRj ? '触点' : '针脚';
  if (state.selectedPin == null || state.selectedPin >= conn.pins.length) state.selectedPin = 0;
  /* 切换连接器时清空搜索：否则新连接器可能整表空白，让人以为没有针脚 */
  if (pinSearchConn !== conn.id) { pinSearchConn = conn.id; state.pinSearch = ''; }
  head.textContent = pinHeadText(conn);

  /* 工具行 */
  var th = '';
  th += '<select id="presetSel" title="功能预设"><option value="">— 功能预设 —</option>';
  th += '<optgroup label="常用预设">';
  PIN_PRESETS.forEach(function (p) { th += '<option value="' + p.id + '">' + p.label + '</option>'; });
  th += '</optgroup>';
  if (state.customPresets.length) {
    th += '<optgroup label="自定义预设">';
    state.customPresets.forEach(function (p) {
      th += '<option value="CP:' + p.id + '">' + escAttr(p.label) + '（' + p.entries.length + '）</option>';
    });
    th += '</optgroup>';
  }
  th += '</select>';
  th += '<button class="btn" id="btnPreset" title="用预设填充功能名称与行业常用线色">应用</button>';
  th += '<label class="chk" style="font-size:11px;color:var(--muted);white-space:nowrap" title="勾选后预设只填功能名称、不改变颜色"><input type="checkbox" id="presetNamesOnly"> 仅名称</label>';
  th += '<button class="btn" id="btnSmart" title="按功能名关键词匹配线色：棕=+24V 蓝=0V 黄绿=PE 灰=屏蔽 等">智能配色</button>';
  th += '<button class="btn" id="btnPinNo" title="空白功能名填充为 PIN n">编号填充</button>';
  th += '<button class="btn" id="btnBulk" title="批量上色 / 生成线号 / 清空">批量…</button>';
  th += '<select id="pinFilter" title="针脚表显示筛选（仅影响右栏表格显示，不影响配置与出图）">' +
    '<option value="all"' + (state.pinFilter !== 'def' && state.pinFilter !== 'undef' ? ' selected' : '') + '>全部 ' + conn.pins.length + (isRj ? ' 触点' : ' 针') + '</option>' +
    '<option value="def"' + (state.pinFilter === 'def' ? ' selected' : '') + '>仅已定义</option>' +
    '<option value="undef"' + (state.pinFilter === 'undef' ? ' selected' : '') + '>仅未定义</option></select>';
  th += '<input type="search" id="pinSearch" value="' + escAttr(state.pinSearch || '') + '" placeholder="搜索' + pinWord + '…（/）" ' +
    'title="按功能 / ' + (isRj ? '线对 / 线色' : '线号 / 颜色') + ' / 备注 / ' + (isRj ? '触点号' : '针号') +
    '过滤，空格分词同时满足；只影响表格显示，不动配置与出图。按 / 可直接聚焦此框，Esc 清空" style="width:148px">';
  /* 预览条「显示未定义针脚」开关在本表生效：取消勾选时未定义针脚整行隐藏（图上仍显示全部针脚） */
  var hideUndef = state.showUndefined === false;
  if (hideUndef) {
    var hiddenN = 0;
    conn.pins.forEach(function (p) { if (!p.name) hiddenN++; });
    th += '<span class="hint" style="white-space:nowrap" title="在预览条勾选「显示未定义针脚」可显示这些行；连接器图始终显示全部针脚">已隐藏 ' + hiddenN + ' 个未定义' + pinWord + '</span>';
  }
  th += '<button class="btn btn-ghost" id="btnClearName">清空功能</button>';
  tools.innerHTML = th;

  /* 针脚表（功能名输入框带自动补全；按筛选/搜索显示，data-i 仍为真实索引） */
  renderPinTable();
  tools.querySelector('#pinSearch').addEventListener('input', function () {
    state.pinSearch = this.value;
    renderPinTable();
  });

  /* 自定义功能 / 预设面板 */
  renderFnPanel();

  /* 事件：应用预设（含自定义预设；可选仅填名称） */
  tools.querySelector('#btnPreset').addEventListener('click', function () {
    var v = tools.querySelector('#presetSel').value;
    if (!v) { toast('请先选择预设'); return; }
    var namesOnly = !!tools.querySelector('#presetNamesOnly').checked;
    if (v.indexOf('CP:') === 0) {
      var cp = null;
      state.customPresets.forEach(function (p) { if (p.id === v.slice(3)) cp = p; });
      if (!cp) return;
      breakUndoSegment();
      var res = applyPinPreset(cp, conn.pins, namesOnly);
      res.forEach(function (p, i) { conn.pins[i] = p; });
      renderPinPanel(); scheduleRender(); saveStateDebounced();
      toast('已应用预设：' + cp.label + (namesOnly ? '（仅名称）' : '（含常用线色）'), changedSinceMark());
      return;
    }
    var preset = null;
    PIN_PRESETS.forEach(function (p) { if (p.id === v) preset = p; });
    if (!preset) return;
    breakUndoSegment();
    var res2 = applyPinPreset(preset, conn.pins, namesOnly);
    res2.forEach(function (p, i) { conn.pins[i] = p; });
    renderPinPanel(); scheduleRender(); saveStateDebounced();
    toast('已应用预设：' + preset.label + (namesOnly ? '（仅名称）' : '（含常用线色）'), changedSinceMark());
  });
  /* 批量处理弹窗 */
  tools.querySelector('#btnBulk').addEventListener('click', function () { openBulkDialog(); });
  /* 针脚表筛选（仅影响右栏显示） */
  tools.querySelector('#pinFilter').addEventListener('change', function () {
    state.pinFilter = this.value;
    renderPinPanel();
    saveStateDebounced();
  });
  tools.querySelector('#btnSmart').addEventListener('click', function () {
    breakUndoSegment();
    var n = 0;
    conn.pins.forEach(function (p) {
      var code = smartColorCode(p.name);
      if (code) { p.color = code; n++; }
    });
    renderPinPanel(); scheduleRender(); saveStateDebounced();
    toast(n ? ('已智能配色 ' + n + ' 针') : '没有匹配到可配色的功能名', n > 0 && changedSinceMark());
  });
  tools.querySelector('#btnPinNo').addEventListener('click', function () {
    conn.pins.forEach(function (p) { if (!p.name) p.name = 'PIN ' + p.no; });
    renderPinPanel(); scheduleRender(); saveStateDebounced();
  });
  tools.querySelector('#btnClearName').addEventListener('click', function () {
    breakUndoSegment();
    conn.pins.forEach(function (p) { p.name = ''; });
    renderPinPanel(); scheduleRender(); saveStateDebounced();
    toast('已清空 ' + conn.label + ' 的功能名', changedSinceMark());
  });

  /* 行选择：单击单选；Shift+点击选范围；Ctrl/Cmd+点击加选或减选。
     表格单独重绘（搜索 / Esc 还原）后行元素是新节点，所以绑定放在 renderPinTable 末尾统一做 */
  bindPinRowEvents();
}

function applyZoom(svg) {
  var z = document.getElementById('zoomSel').value;
  if (z === 'fit') {
    svg.style.width = '100%';
  } else {
    svg.style.width = Math.round(svg.viewBox.baseVal.width * parseFloat(z)) + 'px';
  }
  svg.style.height = 'auto';
}

function renderSheet() {
  var host = document.getElementById('sheetHost');
  host.replaceChildren();
  if (!state.connectors.length) {
    var d = document.createElement('div');
    d.className = 'empty';
    d.textContent = '请在左侧点击「+ 新增连接器」开始配置';
    host.appendChild(d);
    return;
  }
  var svg = buildSheetSVG(state.exportGender || 'both', {
    faces: state.viewFaces || { male: 'front', female: 'front' },
    style: state.exportStyle || 'full'
  });
  applyZoom(svg);
  host.appendChild(svg);
  /* 图上针脚点击 → 直接打开该针编辑器（data-conn + data-pin 由绘制层标记） */
  Array.prototype.forEach.call(svg.querySelectorAll('[data-pin]'), function (sh) {
    sh.addEventListener('click', function (e) {
      e.stopPropagation();
      openPinEditor(sh.getAttribute('data-conn'), parseInt(sh.getAttribute('data-pin'), 10));
    });
  });
  highlightSelectedPin();
}

/* 高亮预览图上当前编辑的针脚（跟随 state.selected / state.selectedPin） */
function highlightSelectedPin() {
  var host = document.getElementById('sheetHost');
  if (!host) return;
  Array.prototype.forEach.call(host.querySelectorAll('[data-pin]'), function (sh) {
    var on = sh.getAttribute('data-conn') === state.selected &&
      parseInt(sh.getAttribute('data-pin'), 10) === (state.selectedPin == null ? -1 : state.selectedPin + 1);
    sh.classList.toggle('pinsel', on);
  });
}

/* 表格内键盘走位：跳到上/下一可见行的同一列，并把选中针跟着带过去 */
function moveCellFocus(input, delta) {
  var tr = input.closest ? input.closest('tr') : null;
  if (!tr || !tr.dataset.i) return;
  var rows = Array.prototype.slice.call(tr.parentNode.querySelectorAll('tr[data-i]'));
  var next = rows[rows.indexOf(tr) + delta];
  if (!next) return;
  var target = next.querySelector('[data-f="' + input.dataset.f + '"]');
  if (!target) return;
  var ni = parseInt(next.dataset.i, 10);
  if (!isNaN(ni)) {
    state.selectedPin = ni;
    state.selectedPins = [ni];
    state.lastPinIdx = ni;
    rows.forEach(function (r) {
      var ri = parseInt(r.dataset.i, 10);
      r.classList.toggle('active', ri === ni);
      r.classList.remove('multi');
    });
    var conn = getSel();
    var hd = document.getElementById('pinHead');
    if (conn && hd) hd.textContent = pinHeadText(conn);
    highlightSelectedPin();
  }
  target.focus();
  if (target.select) { try { target.select(); } catch (err) { /* select 在部分输入类型上会抛错 */ } }
  if (next.scrollIntoView) next.scrollIntoView({ block: 'nearest' });
}

/* 悬停表格行 → 预览图上同一针号的所有视图一起高亮 */
function hoverPinsInSheet(pinIdx, on) {
  var conn = getSel();
  if (!conn || !conn.pins[pinIdx]) return;
  var no = String(conn.pins[pinIdx].no);
  Array.prototype.forEach.call(document.querySelectorAll('#sheetHost [data-pin]'), function (sh) {
    if (sh.getAttribute('data-conn') === conn.id && sh.getAttribute('data-pin') === no) {
      sh.classList.toggle('pinhover', on);
    }
  });
}

/* 悬停图上针脚 → 高亮表格对应行（只对当前连接器；行被筛选隐藏时什么也不做） */
function hoverRowForPin(connId, no, on) {
  if (connId !== state.selected) return;
  var conn = getSel();
  if (!conn) return;
  var idx = -1;
  conn.pins.forEach(function (p, i) { if (String(p.no) === String(no)) idx = i; });
  if (idx < 0) return;
  var tr = document.querySelector('#pinTableWrap tr[data-i="' + idx + '"]');
  if (tr) tr.classList.toggle('hover', on);
}

function refreshProjectInputs() {
  document.getElementById('pName').value = state.project.name || '';
  document.getElementById('pNo').value = state.project.no || '';
  document.getElementById('pVer').value = state.project.ver || '';
  document.getElementById('pAuthor').value = state.project.author || '';
  document.getElementById('pDate').value = state.project.date || '';
}

/* 顶部/预览工具条控件与状态同步 */
function updateStageHint() {
  var el2 = document.getElementById('stageHint');
  if (el2) {
    var st = currentExportOpts();
    var conn = getSel();
    var kind = conn ? conn.kind : 'circle';
    var a = kind === 'rj45' ? '水晶头' : '公头';
    var b = kind === 'rj45' ? '网口' : '母座';
    el2.textContent = '预览与导出：' + modeTag(st.mode) + ' · ' + a + ' ' +
      (state.viewFaces.male === 'both' ? '双面' : faceTag(state.viewFaces.male, kind)) + ' · ' + b + ' ' +
      (state.viewFaces.female === 'both' ? '双面' : faceTag(state.viewFaces.female, kind)) +
      ' · ' + styleTag(st.style) + '（导出选项… 可改版式；点击图上针脚可直接编辑，Alt+↑↓ 换针、Alt+←→ 换连接器）';
  }
}

/* 顶部视图控件随当前连接器类型改称呼：网线用 配合面 / 端接面（压接·打线），不叫焊接面 */
function syncFaceLabels() {
  var conn = getSel();
  var isRj = !!(conn && conn.kind === 'rj45');
  var lm = document.getElementById('faceMaleLabel');
  var lf = document.getElementById('faceFemaleLabel');
  if (lm) lm.textContent = isRj ? '水晶头' : '公头';
  if (lf) lf.textContent = isRj ? '网口' : '母座';
  [document.getElementById('faceMale'), document.getElementById('faceFemale')].forEach(function (sel) {
    if (!sel || sel.options.length < 3) return;
    sel.options[0].textContent = '插合面';
    sel.options[1].textContent = '接线面';
    sel.title = isRj
      ? '网线视图：插合面（金手指 / 网口开口）/ 接线面（水晶头 IDC 压线槽 / 模块 110 打线端子）/ 双面'
      : '插合面（针孔面）/ 接线面（背面焊接面）/ 双面';
  });
  var eg = document.getElementById('exportGender');
  if (eg && eg.options.length >= 3) {
    eg.options[1].textContent = isRj ? '仅水晶头（公）' : '仅公头（针）';
    eg.options[2].textContent = isRj ? '仅网口（母）' : '仅母座（孔）';
  }
}

function syncTopControls() {
  var su = document.getElementById('showUndef');
  if (su) su.checked = state.showUndefined !== false;
  var sl = document.getElementById('showLeads');
  if (sl) sl.checked = state.showLeads !== false;
  var eg = document.getElementById('exportGender');
  if (eg) eg.value = state.exportGender || 'both';
  var fm = document.getElementById('faceMale');
  if (fm) fm.value = (state.viewFaces && state.viewFaces.male) || 'front';
  var ff = document.getElementById('faceFemale');
  if (ff) ff.value = (state.viewFaces && state.viewFaces.female) || 'front';
  syncFaceLabels();
  updateStageHint();
}

function renderAll() {
  refreshProjectInputs();
  syncTopControls();
  renderConnList();
  renderConnEditor();
  renderAudit();
  renderPinPanel();
  renderSheet();
  updateUndoButtons();
}

/* ---------------- 新增连接器弹窗 ---------------- */
var mForm = { kind: 'circle', model: 'GX16-8', gender: 'male', label: '', desc: '', cPins: 4, cRows: '5,4', cCols: 3, cRowsN: 3, custom: false };

function openAddModal() {
  mForm = { kind: 'circle', model: 'GX16-8', gender: 'male', label: nextLabel(), desc: '', cPins: 4, cRows: '5,4', cCols: 3, cRowsN: 3, custom: false };
  /* 型号下拉 */
  var mc = document.getElementById('mCircleModel');
  mc.innerHTML = CIRCLE_LIB.map(function (m) {
    return '<option value="' + m.id + '"' + (m.id === 'GX16-8' ? ' selected' : '') + '>' + m.id + '（' + m.pins + '芯 · ' + ringsDesc(m.rings) + '）</option>';
  }).join('');
  var md = document.getElementById('mDBModel');
  md.innerHTML = DB_LIB.map(function (m) {
    return '<option value="' + m.id + '"' + (m.id === 'DB9' ? ' selected' : '') + '>' + dbLabel(m) + '</option>';
  }).join('');
  setMTab('circle');
  document.getElementById('mLabel').value = mForm.label;
  document.getElementById('mDesc').value = '';
  document.getElementById('mCPins').value = '4';
  document.getElementById('mCRows').value = '5,4';
  document.getElementById('mCCols').value = '3';
  document.getElementById('mCRowsN').value = '3';
  document.querySelector('input[name="mGender"][value="male"]').checked = true;
  document.getElementById('modalMask').classList.remove('hidden');
}

function setMTab(kind) {
  mForm.kind = kind;
  mForm.custom = (kind === 'custom');
  document.getElementById('tabCircle').classList.toggle('active', kind === 'circle');
  document.getElementById('tabDB').classList.toggle('active', kind === 'db');
  document.getElementById('tabRJ45').classList.toggle('active', kind === 'rj45');
  document.getElementById('tabCustom').classList.toggle('active', kind === 'custom');
  document.getElementById('mCircle').style.display = kind === 'circle' ? '' : 'none';
  document.getElementById('mDB').style.display = kind === 'db' ? '' : 'none';
  document.getElementById('mRJ45').style.display = kind === 'rj45' ? '' : 'none';
  document.getElementById('mCustom').style.display = kind === 'custom' ? '' : 'none';
  var isRj = kind === 'rj45';
  document.getElementById('mGenderLabel').textContent = isRj ? '公 / 母' : '针 / 孔';
  document.getElementById('mGenderMaleTxt').textContent = isRj ? '水晶头（公）' : '针头（公）';
  document.getElementById('mGenderFemaleTxt').textContent = isRj ? '网口模块（母）' : '孔座（母）';
  if (kind === 'custom') syncCustomKind();
}

function syncCustomKind() {
  var k = document.getElementById('mCustomKind').value;
  document.getElementById('mCustomCircleRow').style.display = k === 'circle' ? '' : 'none';
  document.getElementById('mCustomDBRow').style.display = k === 'db' ? '' : 'none';
  document.getElementById('mCustomRectRow').style.display = k === 'rect' ? '' : 'none';
}

function modalAdd() {
  var o = {
    label: document.getElementById('mLabel').value.trim() || nextLabel(),
    gender: document.querySelector('input[name="mGender"]:checked').value,
    desc: document.getElementById('mDesc').value.trim()
  };
  if (mForm.custom) {
    var k = document.getElementById('mCustomKind').value;
    if (k === 'circle') {
      o.kind = 'circle'; o.model = 'CUSTOM';
      o.cPins = clamp(parseInt(document.getElementById('mCPins').value, 10) || 4, 1, 24);
    } else if (k === 'db') {
      o.kind = 'db'; o.model = 'CUSTOM';
      o.cRows = document.getElementById('mCRows').value.trim() || '5,4';
    } else {
      o.kind = 'rect'; o.model = 'CUSTOM';
      o.cCols = clamp(parseInt(document.getElementById('mCCols').value, 10) || 3, 1, 8);
      o.cRowsN = clamp(parseInt(document.getElementById('mCRowsN').value, 10) || 3, 1, 8);
    }
  } else if (mForm.kind === 'rj45') {
    o.kind = 'rj45';
    o.model = document.getElementById('mRJ45Model').value || 'RJ45';
  } else if (mForm.kind === 'circle') {
    o.kind = 'circle';
    o.model = document.getElementById('mCircleModel').value;
  } else {
    o.kind = 'db';
    o.model = document.getElementById('mDBModel').value;
  }
  var conn = makeConn(o);
  state.connectors.push(conn);
  state.selected = conn.id;
  state.selectedPin = 0;
  document.getElementById('modalMask').classList.add('hidden');
  /* 刚建的连接器若被筛选条件挡住会「凭空消失」，此时自动清空筛选 */
  if (!visibleConns(state.connectors, state.connFilter).some(function (c) { return c.id === conn.id; })) setConnFilter('');
  renderAll();
  saveStateDebounced();
  toast('已添加 ' + conn.label + '（' + conn.pins.length + '芯）');
}

/* ---------------- 初始化 ---------------- */
/* Esc 的去向：先关最上层弹窗（针脚编辑器 → 批量 → 导出 → 新增），
   没有弹窗时退出当前输入框；焦点在筛选框则顺手清空关键词。 */
function closeTopLayer() {
  var order = [
    { id: 'pinEditMask', fn: closePinEditor },
    { id: 'bulkMask', fn: closeBulkDialog },
    { id: 'exportMask', fn: closeExportDialog },
    { id: 'modalMask', fn: null }
  ];
  for (var i = 0; i < order.length; i++) {
    var m = document.getElementById(order[i].id);
    if (!m || m.classList.contains('hidden')) continue;
    if (order[i].fn) order[i].fn();
    else m.classList.add('hidden');
    return;
  }
  var ae = document.activeElement;
  if (!ae || ae === document.body) return;
  if (ae.id === 'connFilter') {
    if (state.connFilter) setConnFilter('');
    ae.blur();
    return;
  }
  var tag = ae.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') ae.blur();
}

function initApp() {
  state = loadState() || defaultState();
  if (!state.selected && state.connectors.length) state.selected = state.connectors[0].id;
  if (state.selectedPin == null || state.selectedPin < 0) state.selectedPin = 0;
  if (!Array.isArray(state.selectedPins) || !state.selectedPins.length) {
    state.selectedPins = [Math.min(state.selectedPin, (getSel() ? getSel().pins.length - 1 : 0))];
  }
  pendingSnap = dataSnapshot();
  lastSnapAt = Date.now();

  /* 顶部项目字段 */
  function bindText(id, setter) {
    var e = document.getElementById(id);
    e.addEventListener('input', function () {
      setter(e.value);
      scheduleRender();
      saveStateDebounced();
    });
  }
  bindText('pName', function (v) { state.project.name = v; });
  bindText('pNo', function (v) { state.project.no = v; });
  bindText('pVer', function (v) { state.project.ver = v; });
  bindText('pAuthor', function (v) { state.project.author = v; });
  document.getElementById('pDate').addEventListener('input', function () {
    state.project.date = this.value;
    scheduleRender();
    saveStateDebounced();
  });

  /* 顶部按钮：快速导出（按当前版式/倍率）+ 导出选项弹窗 */
  document.getElementById('btnPng').addEventListener('click', function () { doExport('png', 'sheet', currentExportOpts()); });
  document.getElementById('btnSvg').addEventListener('click', function () { doExport('svg', 'sheet', currentExportOpts()); });
  document.getElementById('btnCopy').addEventListener('click', function () { doExport('copy', 'sheet', currentExportOpts()); });
  document.getElementById('btnPrint').addEventListener('click', function () { doExport('print', 'sheet', currentExportOpts()); });
  document.getElementById('btnExportOpts').addEventListener('click', function () { openExportDialog('sheet'); });
  document.getElementById('btnExportOpts2').addEventListener('click', function () { openExportDialog('sheet'); });
  document.getElementById('btnSave').addEventListener('click', saveJSON);
  document.getElementById('btnUndo').addEventListener('click', doUndo);
  document.getElementById('btnRedo').addEventListener('click', doRedo);
  document.getElementById('btnOpen').addEventListener('click', function () {
    document.getElementById('fileInput').click();
  });
  document.getElementById('fileInput').addEventListener('change', function () {
    if (this.files && this.files[0]) openJSON(this.files[0]);
    this.value = '';
  });
  /* 连接器列表筛选：只重绘左栏，保住输入框焦点（关键词不写入存档，刷新后回到全量） */
  document.getElementById('connFilter').addEventListener('input', function () {
    state.connFilter = this.value;
    renderConnList();
  });
  document.getElementById('btnReset').addEventListener('click', function () {
    if (!window.confirm('恢复内置示例将覆盖当前配置，确定？')) return;
    state = defaultState();
    state.selected = state.connectors[0].id;
    undoStack = []; redoStack = []; pendingSnap = dataSnapshot(); lastSnapAt = 0;
    renderAll();
    saveState();
    toast('已恢复示例配置');
  });

  /* 左栏 */
  document.getElementById('btnAdd').addEventListener('click', openAddModal);

  /* 弹窗 */
  document.getElementById('tabCircle').addEventListener('click', function () { setMTab('circle'); });
  document.getElementById('tabDB').addEventListener('click', function () { setMTab('db'); });
  document.getElementById('tabRJ45').addEventListener('click', function () { setMTab('rj45'); });
  document.getElementById('tabCustom').addEventListener('click', function () { setMTab('custom'); });
  document.getElementById('mCustomKind').addEventListener('change', syncCustomKind);
  document.getElementById('mOk').addEventListener('click', modalAdd);
  document.getElementById('mCancel').addEventListener('click', function () {
    document.getElementById('modalMask').classList.add('hidden');
  });
  document.getElementById('modalMask').addEventListener('click', function (e) {
    if (e.target === this) this.classList.add('hidden');
  });

  /* 缩放 */
  document.getElementById('zoomSel').addEventListener('change', function () { renderSheet(); });

  /* 批量处理弹窗 */
  initBulkDialog();

  /* 图上针脚直接编辑器 */
  initPinEditor();

  /* 预览工具条：显示未定义针脚 / 视图范围 / 公母各自焊面 */
  document.getElementById('showUndef').addEventListener('change', function () {
    state.showUndefined = this.checked;
    var exU = document.getElementById('exHideUndef');
    if (exU) exU.checked = this.checked;          /* 反向同步导出弹窗里的同名复选框 */
    renderPinPanel();   /* 开关只影响右栏针脚定义表的行；连接器图始终画全部针脚 */
    scheduleRender();
    saveStateDebounced();
  });
  /* 预览工具条：功能引线（图上是否标出功能名；多针型号关掉可让图更紧凑） */
  document.getElementById('showLeads').addEventListener('change', function () {
    state.showLeads = this.checked;
    var exL = document.getElementById('exLeads');
    if (exL) exL.checked = this.checked;          /* 反向同步导出弹窗里的同名复选框 */
    scheduleRender();
    saveStateDebounced();
  });
  document.getElementById('exportGender').addEventListener('change', function () {
    state.exportGender = this.value;
    scheduleRender();
    updateStageHint();
    saveStateDebounced();
  });
  document.getElementById('faceMale').addEventListener('change', function () {
    state.viewFaces.male = this.value;
    scheduleRender();
    updateStageHint();
    saveStateDebounced();
  });
  document.getElementById('faceFemale').addEventListener('change', function () {
    state.viewFaces.female = this.value;
    scheduleRender();
    updateStageHint();
    saveStateDebounced();
  });

  /* 导出选项弹窗 */
  Array.prototype.forEach.call(document.querySelectorAll('input[name="exScope"]'), function (r) {
    r.addEventListener('change', function () {
      exportScope = this.value;
      updateExportSummary();
    });
  });
  document.getElementById('exStyle').addEventListener('change', updateExportSummary);
  document.getElementById('exScale').addEventListener('change', updateExportSummary);
  document.getElementById('exPng').addEventListener('click', function () { exportFromDialog('png'); });
  document.getElementById('exSvg').addEventListener('click', function () { exportFromDialog('svg'); });
  document.getElementById('exCsv').addEventListener('click', function () { exportFromDialog('csv'); });
  document.getElementById('exCopy').addEventListener('click', function () { exportFromDialog('copy'); });
  document.getElementById('exPrint').addEventListener('click', function () { exportFromDialog('print'); });
  /* 导出弹窗「显示未定义针脚」：与预览条联动，控制导出接线表是否包含未定义行（图始终画全部针脚） */
  document.getElementById('exHideUndef').addEventListener('change', function () {
    state.showUndefined = this.checked;
    syncTopControls();
    renderPinPanel();
    scheduleRender();
    saveStateDebounced();
    updateExportSummary();
  });
  /* 导出弹窗「功能引线」：与预览条联动，实时同步预览 */
  document.getElementById('exLeads').addEventListener('change', function () {
    state.showLeads = this.checked;
    syncTopControls();
    scheduleRender();
    saveStateDebounced();
    updateExportSummary();
  });
  document.getElementById('exCancel').addEventListener('click', closeExportDialog);
  document.getElementById('exportMask').addEventListener('click', function (e) {
    if (e.target === this) this.classList.add('hidden');
  });

  /* 快捷键：Ctrl+Z / Ctrl+Y（Ctrl+Shift+Z）撤销重做，Ctrl+S 存 JSON，Ctrl+E 快速导出 PNG，
     Alt+方向键导航针脚与连接器，Esc 关闭弹窗或退出输入框（输入框内同样生效） */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      var k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); doRedo(); }
      else if (k === 's') { e.preventDefault(); saveJSON(); }
      else if (k === 'e') { e.preventDefault(); doExport('png', 'sheet', currentExportOpts()); }
      return;
    }
    /* 按 / 聚焦针脚搜索（不在输入框里时才接管，避免影响正常输入） */
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var ae0 = document.activeElement;
      var tg0 = ae0 && ae0.tagName ? ae0.tagName : '';
      if (tg0 === 'INPUT' || tg0 === 'SELECT' || tg0 === 'TEXTAREA' || (ae0 && ae0.isContentEditable)) return;
      var ps0 = document.getElementById('pinSearch');
      if (ps0) { e.preventDefault(); ps0.focus(); ps0.select(); return; }
    }
    if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.defaultPrevented) return;   /* 弹窗自己已处理（针脚编辑器） */
      closeTopLayer();
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      var a = e.key.toLowerCase();
      if (a === 'arrowup') { e.preventDefault(); stepSelectedPin(-1); }
      else if (a === 'arrowdown') { e.preventDefault(); stepSelectedPin(1); }
      else if (a === 'arrowleft') { e.preventDefault(); stepConnector(-1); }
      else if (a === 'arrowright') { e.preventDefault(); stepConnector(1); }
    }
  });

  /* 校验面板：条目点击跳转 / 重新校验 / 导出对接对照表 */
  document.getElementById('auditList').addEventListener('click', function (e) {
    var row = e.target && e.target.closest ? e.target.closest('.audit-item.jump') : null;
    if (!row) return;
    var it = lastAudit[parseInt(row.dataset.i, 10)];
    if (it) jumpToIssue(it);
  });
  document.getElementById('auditRefresh').addEventListener('click', function () {
    renderAudit();
    toast('已重新校验');
  });
  document.getElementById('auditCsv').addEventListener('click', exportMateCSV);
  document.getElementById('circuitCsv').addEventListener('click', exportCircuitCSV);

  /* 针脚表输入（事件委托，仅绑定一次；不重绘表格以保留焦点） */
  document.getElementById('pinTableWrap').addEventListener('input', function (e) {
    var conn = getSel();
    if (!conn) return;
    var tr = e.target.closest('tr');
    if (!tr) return;
    var i = parseInt(tr.dataset.i, 10);
    var f = e.target.dataset.f;
    if (!f || isNaN(i) || !conn.pins[i]) return;
    conn.pins[i][f] = e.target.value;
    if (f === 'color') {
      var c = COLOR_MAP[e.target.value];
      var dot = tr.querySelector('.dot');
      if (dot) dot.style.background = c ? c.hex : '#ffffff';
    }
    if (f === 'wire') {
      var isDup = !!e.target.value.trim() &&
        !!dupWireKeys(state.connectors)[normKey(e.target.value)];
      e.target.classList.toggle('dup', isDup);
      if (isDup) e.target.title = '该线号同时出现在另一条回路上，校验面板有明细';
      else e.target.removeAttribute('title');
    }
    renderAudit();
    scheduleRender();
    saveStateDebounced();
  });

  /* 针脚表粘贴（事件委托）：从 Excel / WPS 复制的区域按焦点所在列/行填进去。
     单个单元格仍走浏览器原生粘贴（保留光标位置与插入/替换行为）。 */
  document.getElementById('pinTableWrap').addEventListener('paste', function (e) {
    var conn = getSel();
    if (!conn || !e.clipboardData) return;
    var tr = e.target.closest ? e.target.closest('tr') : null;
    if (!tr || !tr.dataset.i) return;
    var i = parseInt(tr.dataset.i, 10);
    var f = e.target.dataset ? e.target.dataset.f : '';
    if (!f || isNaN(i) || !conn.pins[i]) return;
    var grid = parsePasteGrid(e.clipboardData.getData('text/plain'));
    if (!grid.length) return;
    if (grid.length === 1 && grid[0].length === 1 && f !== 'color') return;   /* 单格文本交给原生粘贴 */
    breakUndoSegment();
    var st = pasteIntoPins(conn.pins, i, f, grid, conn.kind === 'rj45' ? RJ45_PASTE_FIELDS : PASTE_FIELDS);
    e.preventDefault();
    if (!st.cells) { toast('粘贴内容里没有可识别的内容：颜色列可填代号（RD/BU…）或色名（红/蓝…）'); return; }
    noteDataChange(true);
    renderAll();
    saveStateDebounced();
    toast('已粘贴 ' + st.cells + ' 项到 ' + st.pins + ' 个针脚' +
      (i + grid.length > conn.pins.length ? '（超出的 ' + (i + grid.length - conn.pins.length) + ' 行已忽略）' : ''),
      changedSinceMark());
  });

  /* 针脚表键盘录入：Enter / ↓ 存行下移，Shift+Enter / ↑ 上移（同一列），Esc 还原本格 */
  document.getElementById('pinTableWrap').addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && t.tagName === 'INPUT' && t.dataset && t.dataset.f) t.dataset.orig = t.value;
  });
  document.getElementById('pinTableWrap').addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || !t.dataset || !t.dataset.f) return;
    var tr = t.closest ? t.closest('tr') : null;
    var i = tr ? parseInt(tr.dataset.i, 10) : NaN;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();   /* 别让 Esc 继续去关弹窗 / 失焦 */
      var conn = getSel();
      if (!conn || isNaN(i) || !conn.pins[i]) return;
      var f = t.dataset.f;
      if (t.value === t.dataset.orig) { t.blur(); return; }
      var orig = t.dataset.orig == null ? '' : t.dataset.orig;
      conn.pins[i][f] = orig;
      renderPinTable();
      renderAudit();
      scheduleRender();
      saveStateDebounced();
      var again = document.querySelector('#pinTableWrap tr[data-i="' + i + '"] [data-f="' + f + '"]');
      if (again) { again.focus(); again.dataset.orig = orig; }
      toast('已还原本格');
      return;
    }
    var delta = e.key === 'Enter' ? (e.shiftKey ? -1 : 1)
      : (e.key === 'ArrowDown' ? 1 : (e.key === 'ArrowUp' ? -1 : 0));
    if (!delta) return;
    e.preventDefault();
    moveCellFocus(t, delta);
  });

  /* 搜索框：Esc 清空关键词并退出，Enter 收起；/ 在别处随时聚焦到这里 */
  document.getElementById('pinTools').addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t || t.id !== 'pinSearch') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (state.pinSearch) {
        state.pinSearch = '';
        t.value = '';
        renderPinTable();
        saveStateDebounced();
      }
      t.blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      t.blur();
    }
  });

  /* 图上悬停针脚 → 高亮表格对应行（mouseover/out 冒泡；移到 <title> 子节点不算离开） */
  var sheetHost = document.getElementById('sheetHost');
  sheetHost.addEventListener('mouseover', function (e) {
    var sh = e.target && e.target.closest ? e.target.closest('[data-pin]') : null;
    if (!sh) return;
    sh.classList.add('pinhover');
    hoverRowForPin(sh.getAttribute('data-conn'), sh.getAttribute('data-pin'), true);
  });
  sheetHost.addEventListener('mouseout', function (e) {
    var sh = e.target && e.target.closest ? e.target.closest('[data-pin]') : null;
    if (!sh || (e.relatedTarget && sh.contains(e.relatedTarget))) return;
    sh.classList.remove('pinhover');
    hoverRowForPin(sh.getAttribute('data-conn'), sh.getAttribute('data-pin'), false);
  });

  renderAll();
}

/* 把 vendor 所有导出存到一个局部变量 __pinout（不依赖 window） */
var __pinout = {
  computeCirclePins: computeCirclePins,
  computeDBPins: computeDBPins,
  computeRectPins: computeRectPins,
  estTextWidth: estTextWidth,
  luminance: luminance,
  smartColorCode: smartColorCode,
  truncate: truncate,
  clamp: clamp,
  resolveSpec: resolveSpec,
  pinCount: pinCount,
  makeConn: makeConn,
  connFromRecord: connFromRecord,
  dedupeIds: dedupeIds,
  connectorsFrom: connectorsFrom,
  syncPins: syncPins,
  defaultState: defaultState,
  viewGenders: viewGenders,
  genderTag: genderTag,
  genderShort: genderShort,
  modeTag: modeTag,
  faceTag: faceTag,
    facesFor: facesFor,
    needMirror: needMirror,
    mirrorPins: mirrorPins,
    visiblePins: visiblePins,
    connFilterTerms: connFilterTerms,
    connMatches: connMatches,
    visibleConns: visibleConns,
    pinSearchTerms: pinSearchTerms,
    pinMatches: pinMatches,
    exportFileName: exportFileName,
    normalizeViewFaces: normalizeViewFaces,
    tableCols: tableCols,
    tableRowH: tableRowH,
    compactTable: compactTable,
    styleTag: styleTag,
    EXPORT_STYLES: EXPORT_STYLES,
    normalizeCustomFunctions: normalizeCustomFunctions,
    normalizeCustomPresets: normalizeCustomPresets,
    withAlpha: withAlpha,
    applyPinPreset: applyPinPreset,
    syncPinsTo: syncPinsTo,
    parsePasteGrid: parsePasteGrid,
    pasteColor: pasteColor,
    pasteIntoPins: pasteIntoPins,
    PASTE_FIELDS: PASTE_FIELDS,
    genWireNos: genWireNos,
    csvCell: csvCell,
    pinsToCSV: pinsToCSV,
    normKey: normKey,
    findConn: findConn,
    areMated: areMated,
    mateOfConn: mateOfConn,
    matedPairs: matedPairs,
    mateRows: mateRows,
    mateRowJudge: mateRowJudge,
    wireCircuits: wireCircuits,
    dupWireKeys: dupWireKeys,
    pinListText: pinListText,
    natKey: natKey,
    circuitRows: circuitRows,
    circuitsToCSV: circuitsToCSV,
    wireBadChars: wireBadChars,
    auditIssues: auditIssues,
    auditSummary: auditSummary,
    mateToCSV: mateToCSV,
    colorOptions: colorOptions,
    COLORS: COLORS,
    COLOR_MAP: COLOR_MAP,
    CIRCLE_LIB: CIRCLE_LIB,
    DB_LIB: DB_LIB,
    RJ45_LIB: RJ45_LIB,
    GX_SHELLS: GX_SHELLS,
    dbLabel: dbLabel,
    modelAliasText: modelAliasText,
    computeRJ45Pins: computeRJ45Pins,
    RJ45_PAIRS: RJ45_PAIRS,
    RJ45_PAIR_SLOTS: RJ45_PAIR_SLOTS,
    RJ45_ORDER: RJ45_ORDER,
    RJ45_COLOR_CODES: RJ45_COLOR_CODES,
    RJ45_PASTE_FIELDS: RJ45_PASTE_FIELDS,
    rj45PairOf: rj45PairOf,
    rj45PairText: rj45PairText,
    rj45Std: rj45Std,
    rj45StdText: rj45StdText,
    rj45OrderText: rj45OrderText,
    rj45PairIssues: rj45PairIssues,
    applyRJ45OrderColors: applyRJ45OrderColors,
    RING_MODES: RING_MODES,
    gxRings: gxRings,
    circleRings: circleRings,
    ringsDesc: ringsDesc,
    specLine: specLine,
    migrateRingMode: migrateRingMode,
    PIN_PRESETS: PIN_PRESETS
};
/* [Obsidian bridge] initApp() 已禁用：由插件按代码块自行构造 state 并调用渲染函数 */

/* ==========================================================================
 * [Obsidian bridge] 以下由 tools/build-core.js 自动追加，请勿手改本文件。
 * 原脚本只导出了纯函数层，渲染函数与顶层 var state 没有导出；这里补齐，
 * 供 obsidian-pinout 插件复用与原工具完全同源的整张针脚配置图。
 * ======================================================================== */
/* 补齐渲染函数到 __pinout */
__pinout.buildSheetSVG = buildSheetSVG;
__pinout.buildStandaloneSVG = buildStandaloneSVG;
__pinout.buildCardSVG = buildCardSVG;
__pinout.buildConnectorDiagram = buildConnectorDiagram;
__pinout.buildTableSVG = buildTableSVG;
__pinout.usedColors = usedColors;
__pinout.serializeSVG = serializeSVG;
__pinout.svgToDataUrl = svgToDataUrl;
__pinout.svgToPngBlob = svgToPngBlob;
__pinout.setState = function (s) { state = s; return state; };
__pinout.getState = function () { return state; };
__pinout.PIN_PRESETS_BY_ID = (function () {
  var o = {}; PIN_PRESETS.forEach(function (p) { o[p.id] = p; }); return o;
})();


/* ===== Morz 激活层 ===== */
module.exports = {
  async activate(ctx) {
    const core = __pinout;
    if (!core) { console.error('[pinout] vendor not loaded'); return; }

    const SVG_NS = 'http://www.w3.org/2000/svg';

    /* ---------- 文案（en + zh 成对；按调用点现取，不在模块顶层缓存） ---------- */
    const STR = {
      'table.pin':         { en: 'Pin',      zh: '针号' },
      'table.function':    { en: 'Function', zh: '功能' },
      'table.wire':        { en: 'Wire',     zh: '线号' },
      'table.color':       { en: 'Color',    zh: '颜色' },
      'table.note':        { en: 'Note',     zh: '备注' },
      'error.noConn':      { en: 'Declare at least one @conn', zh: '必须声明至少一个 @conn' },
      'error.multiConn':   { en: 'One pin block accepts only one @conn (found {n})', zh: '一个 pin 代码块只允许一个 @conn（当前有 {n} 个）' },
      'error.connNoModel': { en: '@conn needs a model (e.g. DB9, GX16-8, RJ45)', zh: '@conn 需要型号（如 DB9、GX16-8、RJ45）' },
      'error.badModel':    { en: 'Unsupported model "{model}" (supported: DB9…HD104, GX shell-pins e.g. GX16-8, RJ45)', zh: '不支持的型号「{model}」（支持 DB9…HD104、GX壳体-芯数 如 GX16-8、RJ45）' },
      'error.pinNoConn':   { en: 'Pin rows must come after @conn: {line}', zh: '针脚行必须写在 @conn 之后：{line}' },
      'error.pinFormat':   { en: 'Invalid pin row (expected: no | name | color | wire [| note]): {line}', zh: '针脚行格式错误（应为：针号 | 功能 | 颜色 | 线号 | 备注）：{line}' },
      'error.pinNumber':   { en: 'Pin number must be a positive integer: {line}', zh: '针脚号必须是正整数：{line}' },
      'error.pinRange':    { en: 'Pin {no} is out of range for {model} ({total} pins)', zh: '针脚号 {no} 超出 {model} 的针数范围（共 {total} 针）' },
      'error.noDiagram':   { en: 'Unable to render the pinout diagram', zh: '无法生成接口图' },
      'error.unknownDirective': { en: 'Unsupported directive {name} (supported: @标题/@title, @图注/@caption, @接口/@连接器/@conn, @网口/@rj45, @表/@list)', zh: '不支持的指令 {name}（仅支持 @标题/@title、@图注/@caption、@接口/@连接器/@conn、@网口/@rj45、@表/@list）' },
      'error.rj45Param':   { en: 'Unrecognized @网口 parameter "{tok}" (use: 水晶头/网口, 配合/端接, T568A/T568B)', zh: '@网口 参数无法识别：「{tok}」（可用：水晶头/网口、配合/端接、T568A/T568B）' },
      'error.rj45Empty':   { en: '@网口 needs pin rows or a wiring standard (T568A/T568B)', zh: '@网口 需要写引脚行或线序标准（T568A/T568B）' },
      'aria.diagram':      { en: 'Pinout diagram: {label} {model}', zh: '接口图：{label} {model}' }
    };

    function tr(key, vars) {
      const item = STR[key] || { en: key, zh: key };
      let s = '';
      if (ctx.i18n && typeof ctx.i18n.t === 'function') {
        try { s = ctx.i18n.t(key, { en: item.en, zh: item.zh }); } catch (e) { s = ''; }
      }
      if (!s) {
        let lang = 'en';
        try { lang = (ctx.i18n && typeof ctx.i18n.language === 'function') ? ctx.i18n.language() : 'en'; } catch (e) { /* keep en */ }
        s = String(lang || '').toLowerCase().indexOf('zh') === 0 ? (item.zh || item.en) : (item.en || item.zh);
      }
      if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
      return s;
    }

    /* ---------- DSL ---------- */
    /* 精简指令集：只保留 @标题/@title、@接口/@连接器/@conn、@表/@list */
    const KEY_ALIAS = {
      '标题': 'project', 'title': 'project',
      '图注': 'caption', 'caption': 'caption',
      '接口': 'conn', '连接器': 'conn', 'conn': 'conn',
      '网口': 'rj45', 'rj45': 'rj45',
      '表': 'table', 'list': 'table'
    };
    /* @网口 专用词表：端口类型 / 视图面 / 线序标准 */
    const RJ45_TYPE = {
      '水晶头': 'male', '插头': 'male', '公': 'male', '公头': 'male', 'male': 'male', 'plug': 'male',
      '网口': 'female', '插座': 'female', '母': 'female', '母座': 'female', 'female': 'female', 'jack': 'female', 'socket': 'female'
    };
    const RJ45_STD_ORDER = {
      A: ['GNW', 'GN', 'OGW', 'BU', 'BUW', 'OG', 'BNW', 'BN'],
      B: ['OGW', 'OG', 'GNW', 'BU', 'BUW', 'GN', 'BNW', 'BN']
    };
    const RJ45_PAIR_NAME = { BUW: '蓝对', BU: '蓝对', OGW: '橙对', OG: '橙对', GNW: '绿对', GN: '绿对', BNW: '棕对', BN: '棕对' };
    const GENDER_ALIAS = {
      'male': 'male', 'm': 'male', '公': 'male', '公头': 'male', '针头': 'male', '男': 'male',
      'female': 'female', 'f': 'female', '母': 'female', '母座': 'female', '孔座': 'female', '女': 'female',
      'both': 'both', '公母': 'both', '两': 'both'
    };
    /* 面触发词（@接口 与 @网口 共用）：插合面 ← 插合/配合/针孔/合/插；接线面 ← 端接/接线/焊接/线/焊 */
    const FACE_ALIAS = {
      'front': 'front', '插合': 'front', '插合面': 'front', '配合': 'front', '配合面': 'front',
      '针孔': 'front', '针孔面': 'front', '合': 'front', '插': 'front',
      '接触': 'front', '接触面': 'front', '触点': 'front', '触点面': 'front', '金手指面': 'front',
      'solder': 'solder', '端接': 'solder', '端接面': 'solder', '接线': 'solder', '接线面': 'solder',
      '焊接': 'solder', '焊接面': 'solder', '焊': 'solder', '线': 'solder',
      '压接': 'solder', '压接面': 'solder', '压线': 'solder', '压线面': 'solder', '打线': 'solder', '打线面': 'solder', 'term': 'solder',
      'both': 'both', '双面': 'both', '两': 'both'
    };
    const COLOR_ALIAS = {
      '红': 'RD', '棕': 'BN', '橙': 'OG', '黄': 'YE', '绿': 'GN', '蓝': 'BU', '紫': 'PU', '灰': 'GY',
      '白': 'WH', '黑': 'BK', '黄绿': 'YEGN', '粉': 'PK', '青': 'CY',
      '橙白': 'OGW', '绿白': 'GNW', '蓝白': 'BUW', '棕白': 'BNW',
      'RED': 'RD', 'BROWN': 'BN', 'ORANGE': 'OG', 'YELLOW': 'YE', 'GREEN': 'GN', 'BLUE': 'BU',
      'PURPLE': 'PU', 'GREY': 'GY', 'GRAY': 'GY', 'WHITE': 'WH', 'BLACK': 'BK', 'PINK': 'PK', 'CYAN': 'CY'
    };
    const ON_WORDS = ['yes', 'on', 'true', '1', '是', '开', '显示'];
    const OFF_WORDS = ['no', 'off', 'false', '0', '否', '关', '隐藏'];

    function genderToken(t) {
      if (t === 'both' || t === '两' || t === '公母') return 'both';
      const g = GENDER_ALIAS[t];
      return (g && g !== 'both') ? g : null;
    }
    function faceToken(t) {
      if (t === 'both' || t === '两' || t === '双面') return 'both';
      const f = FACE_ALIAS[t];
      return (f && f !== 'both') ? f : null;
    }

    /* 中文原版视图语法：@接口 DB9 | 公 | 焊接 | 母 | 焊接 → 逐对解析「性别 + 可选面」 */
    function parseLegacyViews(segs) {
      const views = [];
      let i = 0;
      while (i < segs.length) {
        let g = genderToken(segs[i].toLowerCase());
        if (g) i++;
        let f = null;
        if (i < segs.length) {
          f = faceToken(segs[i].toLowerCase());
          if (f) i++;
        }
        if (!g && !f) { i++; continue; }
        views.push({ gender: g || 'both', face: f || 'front' });
      }
      return views;
    }

    function parseDSL(src) {
      const lines = String(src == null ? '' : src).split(/\r?\n/);
      const errors = [];
      const project = { name: '', no: '', ver: '', author: '', date: '' };
      let showTable = true;
      const captions = [];
      const connectors = [];
      let cur = null;

      for (let k = 0; k < lines.length; k++) {
        const ln = lines[k].trim();
        if (!ln || ln.startsWith('//') || ln.startsWith('#') || ln.startsWith(';')) continue;

        if (ln.startsWith('@')) {
          const m = ln.match(/^@(\S+)([\s\S]*)$/);
          const rawKey = (m ? m[1] : '').toLowerCase();
          const key = KEY_ALIAS[rawKey];
          const rest = m ? m[2].trim() : '';
          if (!key) { errors.push(tr('error.unknownDirective', { name: '@' + rawKey })); continue; }
          if (key === 'project') {
            project.name = rest;
          } else if (key === 'conn') {
            const segs = rest.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
            if (!segs.length) { errors.push(tr('error.connNoModel')); continue; }
            const zhConnKey = (rawKey === '接口' || rawKey === '连接器');
            let label = '', model = '', restSegs = [], legacyViews = false;
            if (segs.length >= 2 && resolveModel(segs[1])) {
              /* 带位号写法：@conn X1 | DB9 | male | 公头 */
              label = segs[0]; model = segs[1]; restSegs = segs.slice(2);
            } else {
              /* 中文原版写法：@接口 DB9 | 公 | 焊接 | 母 | 焊接（型号在首位） */
              model = segs[0]; restSegs = segs.slice(1);
              legacyViews = zhConnKey && resolveModel(model) !== null;
            }
            model = model.toUpperCase();
            if (!model) { errors.push(tr('error.connNoModel')); continue; }
            cur = { label: label, model: model, gender: 'female', face: 'front', desc: '', views: [], pins: [] };
            if (legacyViews) {
              cur.views = parseLegacyViews(restSegs);
            } else {
              let genderSet = false, faceSet = false;
              for (let i = 0; i < restSegs.length; i++) {
                const low = restSegs[i].toLowerCase();
                if (!genderSet && GENDER_ALIAS[low]) { cur.gender = GENDER_ALIAS[low]; genderSet = true; }
                else if (!faceSet && FACE_ALIAS[low]) { cur.face = FACE_ALIAS[low]; faceSet = true; }
                else if (!cur.desc) cur.desc = restSegs[i];
              }
            }
            connectors.push(cur);
          } else if (key === 'table') {
            const v = rest.toLowerCase();
            if (ON_WORDS.indexOf(v) >= 0) showTable = true;
            else if (OFF_WORDS.indexOf(v) >= 0) showTable = false;
          } else if (key === 'caption') {
            if (rest) captions.push(rest);
          } else if (key === 'rj45') {
            /* @网口 水晶头 | 端接 | T568B  —— 端口类型 / 视图面（可多选）/ 线序标准（可选） */
            const segs = rest.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
            let type = 'male', faces = [], std = null;
            for (let i = 0; i < segs.length; i++) {
              const low = segs[i].toLowerCase();
              if (RJ45_TYPE[low]) type = RJ45_TYPE[low];
              else if (FACE_ALIAS[low]) faces.push(FACE_ALIAS[low]);
              else if (low === 't568a' || low === 'a') std = 'A';
              else if (low === 't568b' || low === 'b') std = 'B';
              else if (low === '自定义' || low === 'custom') std = null;
              else errors.push(tr('error.rj45Param', { tok: segs[i] }));
            }
            if (!faces.length) faces = ['front'];
            faces = faces.filter(function (f, i) { return faces.indexOf(f) === i; });
            cur = { label: '', model: 'RJ45', gender: type, face: faces[0], desc: '', views: [], pins: [], rj45Std: std, rj45DSL: true };
            faces.forEach(function (f) { cur.views.push({ gender: type, face: f }); });
            connectors.push(cur);
          }
          continue;
        }

        if (!cur) { errors.push(tr('error.pinNoConn', { line: ln })); continue; }
        const cols = ln.split('|').map(function (s) { return s.trim(); });
        if (cols.length < 3) { errors.push(tr('error.pinFormat', { line: ln })); continue; }
        if (!/^\d+$/.test(cols[0]) || parseInt(cols[0], 10) < 1) { errors.push(tr('error.pinNumber', { line: ln })); continue; }
        const colorRaw = cols[2] || '';
        const colorUp = colorRaw.toUpperCase();
        const color = COLOR_ALIAS[colorRaw] || COLOR_ALIAS[colorUp] || (core.COLOR_MAP && core.COLOR_MAP[colorUp] ? colorUp : colorUp);
        cur.pins.push({ no: parseInt(cols[0], 10), name: cols[1] || '', color: color, wire: cols[3] || '', note: cols[4] || '' });
      }

      /* @网口 线序标准：未写/留空的引脚自动按 T568A/B 填颜色与线对名；已写的引脚行优先 */
      connectors.forEach(function (cn) {
        if (!cn.rj45Std) return;
        const order = RJ45_STD_ORDER[cn.rj45Std];
        if (!order) return;
        const byNo = {};
        cn.pins.forEach(function (p) { byNo[p.no] = p; });
        for (let i = 1; i <= 8; i++) {
          const color = order[i - 1], pname = RJ45_PAIR_NAME[color] || '';
          if (byNo[i]) {
            if (!byNo[i].color) byNo[i].color = color;
            if (!byNo[i].name) byNo[i].name = pname;
          } else {
            cn.pins.push({ no: i, name: pname, color: color, wire: '', note: '' });
          }
        }
        cn.pins.sort(function (a, b) { return a.no - b.no; });
      });
      connectors.forEach(function (cn) {
        if (cn.rj45DSL && !cn.pins.length) errors.push(tr('error.rj45Empty'));
      });
      if (!connectors.length) errors.push(tr('error.noConn'));
      if (connectors.length > 1) errors.push(tr('error.multiConn', { n: connectors.length }));
      return { errors: errors, project: project, showTable: showTable, captions: captions, connectors: connectors };
    }

    /* ---------- 型号 → vendor kind ---------- */
    function resolveModel(model) {
      const m = String(model || '').toUpperCase();
      function has(lib) { return Array.isArray(lib) && lib.some(function (x) { return x && x.id === m; }); }
      if (has(core.DB_LIB)) return { kind: 'db', model: m };
      if (has(core.RJ45_LIB)) return { kind: 'rj45', model: m };
      if (has(core.CIRCLE_LIB)) return { kind: 'circle', model: m };
      return null;
    }

    function todayStr() {
      try { return new Date().toISOString().slice(0, 10); } catch (e) { return ''; }
    }

    /* ---------- DSL → vendor state ---------- */
    function buildState(parsed, connDsl) {
      const resolved = resolveModel(connDsl.model);
      if (!resolved) return { error: 'badModel' };

      const gender = connDsl.gender === 'male' ? 'male' : 'female';
      let probe;
      try {
        probe = core.makeConn({ label: connDsl.label, kind: resolved.kind, model: resolved.model, gender: gender, desc: connDsl.desc || '' });
      } catch (e) { console.error('[pinout] makeConn probe failed', e); return { error: 'noDiagram' }; }
      const total = (probe && Array.isArray(probe.pins)) ? probe.pins.length : 0;
      if (!total) return { error: 'noDiagram' };

      const byNo = {};
      const rangeErrors = [];
      connDsl.pins.forEach(function (p) {
        if (p.no > total) { rangeErrors.push(tr('error.pinRange', { no: p.no, model: resolved.model, total: total })); return; }
        byNo[p.no] = p;
      });
      if (rangeErrors.length) return { errors: rangeErrors };

      const pinsData = [];
      for (let i = 1; i <= total; i++) {
        const p = byNo[i];
        pinsData.push(p ? [p.name, p.color, p.wire, p.note] : ['', '', '', '']);
      }

      let conn;
      try {
        conn = core.makeConn({
          label: connDsl.label, kind: resolved.kind, model: resolved.model,
          gender: gender, desc: connDsl.desc || '', pinsData: pinsData
        });
      } catch (e) { console.error('[pinout] makeConn failed', e); return { error: 'noDiagram' }; }
      if (!conn || !Array.isArray(conn.pins) || !conn.pins.length) return { error: 'noDiagram' };

      const faceMode = connDsl.face || 'front';
      const rawViews = [];
      if (connDsl.views && connDsl.views.length) {
        connDsl.views.forEach(function (v) { rawViews.push({ gender: v.gender, face: v.face || 'front' }); });
      } else {
        const fs = faceMode === 'both' ? ['front', 'solder'] : [faceMode];
        fs.forEach(function (f) { rawViews.push({ gender: gender, face: f }); });
      }
      /* 展开 both：性别 → 公 + 母；面 → 针孔 + 焊接 */
      const views = [];
      rawViews.forEach(function (v) {
        const gs = v.gender === 'both' ? ['male', 'female'] : [v.gender];
        const fs = v.face === 'both' ? ['front', 'solder'] : [v.face];
        gs.forEach(function (g) { fs.forEach(function (f) { views.push({ gender: g, face: f }); }); });
      });
      if (!views.length) views.push({ gender: gender, face: 'front' });

      const project = {
        name: parsed.project.name || '', no: parsed.project.no || '', ver: parsed.project.ver || '',
        author: '', date: todayStr()
      };
      const st = {
        project: project,
        connectors: [conn],
        selected: conn.id || null,
        selectedPin: 0,
        selectedPins: [0],
        lastPinIdx: null,
        pinFilter: 'all',
        pinSearch: '',
        connFilter: '',
        exportGender: views.length > 1 ? 'both' : views[0].gender,
        viewFaces: {
          male: (views.filter(function (v) { return v.gender === 'male'; })[0] || {}).face || (faceMode === 'both' ? 'front' : faceMode),
          female: (views.filter(function (v) { return v.gender === 'female'; })[0] || {}).face || (faceMode === 'both' ? 'front' : faceMode)
        },
        exportStyle: 'full',
        exportScale: 2,
        showUndefined: true,
        showLeads: true,
        customFunctions: [],
        customPresets: []
      };
      return { state: st, conn: conn, views: views };
    }

    /* ---------- DOM 构建（全部 textContent / 属性，不拼 innerHTML） ---------- */
    function errorBox(messages) {
      const box = document.createElement('div');
      box.className = 'mz-pin mz-pin-errors';
      box.setAttribute('role', 'note');
      messages.forEach(function (msg) {
        const line = document.createElement('div');
        line.className = 'mz-pin-error';
        line.textContent = '⚠ ' + msg;
        box.appendChild(line);
      });
      return box;
    }

    /* 一个代码块 = 一张图：把块内所有视图（公/母 × 针孔/焊接面…）合成到同一个 <svg> 画布，
       共用一张白底，按网格居中排列；导出 / 宿主工具栏 / 打印都只针对这一张图。 */
    function buildComposedSvg(state, views, conn, captions) {
      const PAD = 12; /* vendor buildConnectorDiagram 非紧凑模式的每侧内边距，d.w/d.h 已含 2*PAD */
      const diagrams = [];
      views.forEach(function (v) {
        core.setState(state);
        const d = core.buildConnectorDiagram(conn, v.gender, v.face, 'view');
        if (d && d.g) diagrams.push(d);
      });
      if (!diagrams.length) return null;

      const count = diagrams.length;
      const cols = count <= 2 ? count : Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      const cellW = Math.max.apply(null, diagrams.map(function (d) { return d.w; }));
      const cellH = Math.max.apply(null, diagrams.map(function (d) { return d.h; }));
      const gap = count > 1 ? 18 : 0;
      const gridW = cols * cellW + (cols - 1) * gap;
      const gridH = rows * cellH + (rows - 1) * gap;

      /* 图上方正中文字（@图注/@caption，可多行，整段在画布顶部水平居中） */
      const capLines = (captions || []).map(function (s) { return String(s || '').trim(); }).filter(Boolean);
      const capSize = 14, capLineH = 20, capGap = 6;
      const capBlockH = capLines.length ? capLines.length * capLineH + capGap : 0;
      let maxCapW = 0;
      capLines.forEach(function (line) { maxCapW = Math.max(maxCapW, estTextWidth(line, capSize) + 8); });

      const totalW = Math.max(gridW, maxCapW + 24);
      const totalH = capBlockH + gridH;
      const offX = (totalW - gridW) / 2;

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
      svg.setAttribute('width', String(Math.round(totalW)));
      svg.setAttribute('height', String(Math.round(totalH)));
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', tr('aria.diagram', { label: conn.label || '', model: conn.model || '' }));

      capLines.forEach(function (line, i) {
        txt(svg, totalW / 2, 15 + i * capLineH, line, { size: capSize, weight: 600, anchor: 'middle', fill: '#1f2937' });
      });

      diagrams.forEach(function (d, i) {
        const r = Math.floor(i / cols), c = i % cols;
        const cellX = offX + c * (cellW + gap), cellY = capBlockH + r * (cellH + gap);
        /* 视图在自己的格子里居中：d.w/d.h 已含两侧 PAD，内容原点为 (minX - PAD, minY - PAD) */
        const tx = cellX + (cellW - d.w) / 2 - (d.minX - PAD);
        const ty = cellY + (cellH - d.h) / 2 - (d.minY - PAD);
        /* vendor 原始交互界面的 hover 提示（「点击编辑」）在只读预览里会误导，去掉 <title> */
        if (d.g.querySelectorAll) {
          Array.prototype.forEach.call(d.g.querySelectorAll('title'), function (n) {
            if (n.parentNode) n.parentNode.removeChild(n);
          });
        }
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('transform', 'translate(' + tx + ',' + ty + ')');
        g.appendChild(d.g);
        svg.appendChild(g);
      });
      return svg;
    }

    function buildTable(state, conn) {
      const wrap = document.createElement('div');
      wrap.className = 'mz-pin-table-wrap';
      const table = document.createElement('table');
      table.className = 'mz-pin-table';

      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      ['table.pin', 'table.function', 'table.wire', 'table.color', 'table.note'].forEach(function (k) {
        const th = document.createElement('th');
        th.textContent = tr(k);
        hr.appendChild(th);
      });
      thead.appendChild(hr);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      let rows = 0;
      (conn.pins || []).forEach(function (p) {
        if (!p.name && !p.wire && !p.note && !p.color) return;
        const trEl = document.createElement('tr');
        function cell() {
          const td = document.createElement('td');
          trEl.appendChild(td);
          return td;
        }
        cell().textContent = String(p.no);
        cell().textContent = p.name || '';
        cell().textContent = p.wire || '';
        const colorTd = cell();
        if (p.color) {
          const sw = document.createElement('span');
          sw.className = 'mz-pin-swatch';
          const info = core.COLOR_MAP && core.COLOR_MAP[p.color];
          if (info && info.hex) sw.style.background = info.hex;
          colorTd.appendChild(sw);
          colorTd.appendChild(document.createTextNode(p.color));
        }
        cell().textContent = p.note || '';
        tbody.appendChild(trEl);
        rows++;
      });
      if (!rows) return null;
      table.appendChild(tbody);
      wrap.appendChild(table);
      return wrap;
    }

    function renderPreview(el, parsed, built, meta) {
      const exportMode = !!(meta && meta.mode === 'export');
      const state = built.state;
      const conn = built.conn;

      const root = document.createElement('div');
      root.className = 'mz-pin';

      if (state.project.name || state.project.no || state.project.ver) {
        const head = document.createElement('div');
        head.className = 'mz-pin-title';
        if (state.project.name) head.appendChild(document.createTextNode(state.project.name));
        const metaParts = [state.project.no, state.project.ver].filter(Boolean);
        if (metaParts.length) {
          const metaEl = document.createElement('span');
          metaEl.className = 'mz-pin-title-meta';
          metaEl.textContent = metaParts.join(' · ');
          head.appendChild(metaEl);
        }
        root.appendChild(head);
      }

      const stage = document.createElement('div');
      stage.className = 'mz-pin-views';
      const svg = buildComposedSvg(state, built.views, conn, parsed.captions);
      if (!svg) { el.replaceChildren(errorBox([tr('error.noDiagram')])); return; }
      stage.appendChild(svg);
      root.appendChild(stage);

      if (parsed.showTable) {
        const tableEl = buildTable(state, conn);
        if (tableEl) root.appendChild(tableEl);
      }
      el.replaceChildren(root);

      /* 编辑器内复用宿主图表工具栏（缩放 / 重置 / 下载 SVG / 全屏）；导出态不挂交互控件 */
      if (!exportMode && ctx.markdown && typeof ctx.markdown.diagramControls === 'function') {
        try { ctx.markdown.diagramControls(stage); }
        catch (e) { console.warn('[pinout] diagramControls failed', e); }
      }
    }

    function handleCodeBlock(source, el, meta) {
      el.replaceChildren();
      let parsed;
      try { parsed = parseDSL(source); }
      catch (e) { console.error('[pinout] parse failed', e); el.appendChild(errorBox([tr('error.noDiagram')])); return; }
      if (parsed.errors.length) { el.appendChild(errorBox(parsed.errors)); return; }

      const built = buildState(parsed, parsed.connectors[0]);
      if (built.errors && built.errors.length) { el.appendChild(errorBox(built.errors)); return; }
      if (built.error === 'badModel') { el.appendChild(errorBox([tr('error.badModel', { model: parsed.connectors[0].model })])); return; }
      if (!built.state) { el.appendChild(errorBox([tr('error.noDiagram')])); return; }

      try { renderPreview(el, parsed, built, meta); }
      catch (e) { console.error('[pinout] render failed', e); el.replaceChildren(errorBox([tr('error.noDiagram')])); }
    }

    if (!ctx.markdown || typeof ctx.markdown.codeBlock !== 'function') {
      console.error('[pinout] ctx.markdown.codeBlock unavailable');
      return;
    }
    ctx.markdown.codeBlock('pin', handleCodeBlock);
    ctx.markdown.codeBlock('pinout', handleCodeBlock); /* 兼容旧描述里的围栏名 */
  }
};
