// 工具清单：首页卡片和详情页都从这里读取。
// kind: 'calc' 对应 calcs.js 里的计算定义；'guide' 对应 guides.js 里的资料内容。
window.TOOLS = [
  // ---------- 计算工具 ----------
  { id: 'shaft', title: '轴径初步估算', group: '计算', kind: 'calc',
    desc: '按扭转强度估算最小轴径，考虑键槽修正。' },
  { id: 'gear', title: '齿轮几何尺寸计算', group: '计算', kind: 'calc',
    desc: '标准直齿圆柱齿轮的分度圆、齿顶圆、齿根圆、基圆与中心距。' },
  { id: 'thread', title: '螺纹底孔与螺距查询', group: '计算', kind: 'calc',
    desc: '公制粗牙螺纹底孔速查，也支持自定义直径、螺距（含细牙）估算。' },
  { id: 'weight', title: '型材与零件重量速算', group: '计算', kind: 'calc',
    desc: '圆钢、方钢、板材、管材按尺寸和材料密度计算重量。' },
  { id: 'bolt', title: '螺栓预紧力与拧紧力矩', group: '计算', kind: 'calc',
    desc: '按性能等级、应力截面积和扭矩系数估算预紧力与力矩。' },
  { id: 'bearing', title: '滚动轴承寿命计算', group: '计算', kind: 'calc',
    desc: '按额定动载荷与当量动载荷计算 L10 寿命和工作小时数。' },
  { id: 'bearingCode', title: '轴承型号解读与尺寸查询', group: '计算', kind: 'calc',
    desc: '解读 6205-2RS/C3 等代号，查询 62 系列内径、外径、宽度。' },
  { id: 'spring', title: '圆柱螺旋弹簧刚度', group: '计算', kind: 'calc',
    desc: '压缩/拉伸螺旋弹簧的刚度 k = Gd⁴/(8D³n)。' },
  { id: 'cylinder', title: '气缸/液压缸推力', group: '计算', kind: 'calc',
    desc: '按工作压力、缸径和活塞杆径计算伸出与缩回推力。' },
  { id: 'transmission', title: '电机功率·转速·扭矩', group: '计算', kind: 'calc',
    desc: '扭矩换算、减速比与输出扭矩（含效率）估算。' },
  { id: 'belt', title: '带传动转速与带速', group: '计算', kind: 'calc',
    desc: '按带轮直径估算传动比、从动轮转速和带速。' },
  { id: 'key', title: '平键挤压强度校核', group: '计算', kind: 'calc',
    desc: '按轴径、键尺寸和工作长度估算键连接挤压应力。' },
  { id: 'sheetmetal', title: '钣金折弯展开长度', group: '计算', kind: 'calc',
    desc: '按折弯半径、板厚、角度和 K 因子计算折弯补偿量。' },
  { id: 'fit', title: '公差配合与极限偏差', group: '计算', kind: 'calc',
    desc: '输入尺寸和 H7/g6、H7/k6、H7/p7 等配合，计算上下偏差与极限间隙/过盈。' },

  // ---------- 数据查询 ----------
  { id: 'roughness', title: '表面粗糙度对照', group: '查询', kind: 'guide',
    desc: '常用 Ra 值对应的加工方法与典型应用。' },
  { id: 'heat', title: '常用材料热处理硬度', group: '查询', kind: 'guide',
    desc: '45钢、40Cr、Q235 等常见材料的热处理方式与硬度范围。' },
  { id: 'surface', title: '表面处理工艺对照', group: '查询', kind: 'guide',
    desc: '发黑、镀锌、镀铬、阳极氧化、喷塑等工艺的作用与适用材料。' },
  { id: 'welding', title: '焊接符号速查', group: '查询', kind: 'guide',
    desc: '角焊缝、坡口、现场焊缝、周围焊缝等常用符号含义。' },
  { id: 'profiles', title: '型材规格与重量', group: '查询', kind: 'guide',
    desc: '角钢等常见型材型号表示方法与理论重量（摘录）。' },
  { id: 'oring', title: 'O形圈与密封沟槽', group: '查询', kind: 'guide',
    desc: '选 O 形圈需要确定的参数、标准与沟槽设计依据。' },

  // ---------- 选型指南 ----------
  { id: 'coupling', title: '联轴器选型指南', group: '选型', kind: 'guide',
    desc: '刚性、弹性、膜片、梅花等联轴器的适用场合与选型要点。' }
];
