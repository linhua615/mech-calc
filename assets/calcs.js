// 所有计算器定义。新增一个计算器：在这里加一个与 tools.js 中 id 相同的对象即可。
window.CALCS = {

  shaft: {
    formula: 'd ≥ A0 · ³√(P / n)，再按键槽数量放大并向上取整。',
    fields: [
      { key: 'P', label: '传递功率 P', unit: 'kW', value: 7.5, min: 0, step: 0.1 },
      { key: 'n', label: '转速 n', unit: 'r/min', value: 960, min: 0, step: 1 },
      { key: 'A0', label: '材料系数 A0', type: 'select', value: 112, options: [
        [145, 'Q235 / 20钢（约135～160）'],
        [125, '35钢（约118～135）'],
        [112, '45钢（约107～118）'],
        [102, '40Cr / 35SiMn（约98～107）']
      ]},
      { key: 'key', label: '键槽数量修正', type: 'select', value: 0, options: [
        [0, '0 个'], [0.03, '1 个（+3%）'], [0.07, '2 个（+7%）']
      ]}
    ],
    compute(v) {
      if (!(v.P > 0) || !(v.n > 0)) return [];
      const d0 = v.A0 * Math.cbrt(v.P / v.n);
      const d1 = d0 * (1 + v.key);
      return [
        { label: '理论最小直径', value: d0, unit: 'mm' },
        { label: '考虑键槽后', value: d1, unit: 'mm' },
        { label: '建议取值（向上取整）', value: Math.ceil(d1), unit: 'mm', accent: true, digits: 0 }
      ];
    },
    note: 'A0 取教材推荐范围的中值；结果仅用于结构设计前的初估，之后还需按弯扭合成强度、刚度和标准直径系列校核圆整。'
  },

  gear: {
    formula: 'd = mz；da = d + 2m；df = d − 2.5m；db = d·cosα；a = m(z1+z2)/2',
    fields: [
      { key: 'm', label: '模数 m', unit: 'mm', value: 2.5, min: 0.1, step: 0.1 },
      { key: 'z1', label: '小齿轮齿数 z1', value: 20, min: 1, step: 1 },
      { key: 'z2', label: '大齿轮齿数 z2', value: 80, min: 1, step: 1 },
      { key: 'alpha', label: '压力角 α', type: 'select', value: 20, options: [
        [20, '20°（国标常用）'], [14.5, '14.5°（旧制/英制）']
      ]}
    ],
    compute(v) {
      const a = v.alpha * Math.PI / 180;
      const d1 = v.m * v.z1, d2 = v.m * v.z2;
      const row = (name, d) => [
        { label: name + '分度圆 d', value: d, unit: 'mm' },
        { label: name + '齿顶圆 da', value: d + 2 * v.m, unit: 'mm' },
        { label: name + '齿根圆 df', value: d - 2.5 * v.m, unit: 'mm' },
        { label: name + '基圆 db', value: d * Math.cos(a), unit: 'mm' }
      ];
      return [
        { label: '传动比 i', value: v.z2 / v.z1, digits: 3 },
        { label: '中心距 a', value: v.m * (v.z1 + v.z2) / 2, unit: 'mm', accent: true },
        ...row('小轮', d1), ...row('大轮', d2)
      ];
    },
    note: '按标准直齿圆柱齿轮、齿顶高系数 ha*=1、顶隙系数 c*=0.25 计算；变位齿轮、斜齿轮需另行计算。'
  },

  thread: {
    formula: '常用公制螺纹底孔（经验值）≈ 公称直径 D − 螺距 P；下表为粗牙推荐值。',
    fields: [
      { key: 'id', label: '粗牙规格', type: 'select', value: 'M10', options: [
        'M3','M4','M5','M6','M8','M10','M12','M14','M16','M18','M20','M22','M24','M27','M30','M33','M36'
      ].map(x => [x, x]) },
      { key: 'customD', label: '自定义公称直径 D（不用填 0）', unit: 'mm', value: 0, min: 0 },
      { key: 'customP', label: '自定义螺距 P（细牙填这里）', unit: 'mm', value: 0, min: 0 }
    ],
    compute(v) {
      const T = {
        M3: [0.5, 2.5], M4: [0.7, 3.3], M5: [0.8, 4.2], M6: [1.0, 5.0],
        M8: [1.25, 6.8], M10: [1.5, 8.5], M12: [1.75, 10.2], M14: [2.0, 12.0],
        M16: [2.0, 14.0], M18: [2.5, 15.5], M20: [2.5, 17.5], M22: [2.5, 19.5],
        M24: [3.0, 21.0], M27: [3.0, 24.0], M30: [3.5, 26.5], M33: [3.5, 29.5],
        M36: [4.0, 32.0]
      };
      const [p, drill] = T[v.id];
      const out = [
        { label: v.id + ' 螺距 P（粗牙）', value: p, unit: 'mm' },
        { label: v.id + ' 推荐底孔', value: drill, unit: 'mm', accent: true }
      ];
      if (v.customD > 0 && v.customP > 0) {
        out.push({
          label: `自定义 M${v.customD}×${v.customP} 底孔`,
          value: v.customD - v.customP, unit: 'mm', accent: true, digits: 2
        });
      }
      return out;
    },
    note: '表中为常用粗牙螺纹的经验底孔直径；细牙螺纹（如 M10×1.25、M10×1.0）在下方自定义中填入直径和螺距。实际底孔还受工件材料、螺纹精度和攻丝方式影响，批量加工前查刀具样本或试攻。'
  },

  weight: {
    formula: '质量 m = ρ · A · L / 1000（A 为截面积 mm²，L 为长度 m，ρ 单位 g/cm³）。',
    fields: [
      { key: 'shape', label: '截面形状', type: 'select', value: 'round', options: [
        ['round', '圆钢'], ['square', '方钢'], ['plate', '板材'], ['tube', '圆管']
      ]},
      { key: 'rho', label: '材料密度', type: 'select', value: 7.85, options: [
        [7.85, '碳钢/合金钢 7.85'], [7.93, '不锈钢 7.93'],
        [2.70, '铝合金 2.70'], [8.90, '铜 8.90']
      ]},
      { key: 'd', label: '圆钢直径 d', unit: 'mm', value: 20 },
      { key: 'side', label: '方钢边长 a', unit: 'mm', value: 20 },
      { key: 'w', label: '板宽 w', unit: 'mm', value: 100 },
      { key: 't', label: '板厚 t', unit: 'mm', value: 5 },
      { key: 'D', label: '管外径 D', unit: 'mm', value: 40 },
      { key: 'di', label: '管内径 d', unit: 'mm', value: 30 },
      { key: 'L', label: '长度 L', unit: 'm', value: 1 }
    ],
    compute(v) {
      let A = 0;
      if (v.shape === 'round') A = Math.PI * v.d ** 2 / 4;
      if (v.shape === 'square') A = v.side ** 2;
      if (v.shape === 'plate') A = v.w * v.t;
      if (v.shape === 'tube') A = Math.PI * (v.D ** 2 - v.di ** 2) / 4;
      const mass = v.rho * A * v.L / 1000;
      return [
        { label: '截面积 A', value: A, unit: 'mm²' },
        { label: '理论重量', value: mass, unit: 'kg', accent: true, digits: 2 },
        { label: '每米重量', value: mass / v.L, unit: 'kg/m', digits: 2 }
      ];
    },
    note: '按均匀实心截面的理论重量计算，未计圆角、焊缝、花纹和公差；型材请直接查规格表。'
  },

  bolt: {
    formula: 'As ≈ π/4·(d−0.9382P)²；F₀ = k·σs·As；T ≈ K·F₀·d。',
    fields: [
      { key: 'd', label: '公称直径 d', unit: 'mm', value: 10 },
      { key: 'P', label: '螺距 P', unit: 'mm', value: 1.5 },
      { key: 'grade', label: '性能等级（屈服强度）', type: 'select', value: 640, options: [
        [240, '4.6（σs≈240）'], [400, '5.8（σs≈400）'],
        [640, '8.8（σs≈640）'], [900, '10.9（σs≈900）'], [1080, '12.9（σs≈1080）']
      ]},
      { key: 'ratio', label: '预紧力占屈服比例', type: 'select', value: 0.7, options: [
        [0.6, '60%（一般连接）'], [0.7, '70%（常用）'], [0.8, '80%（严格控制）']
      ]},
      { key: 'K', label: '扭矩系数 K', value: 0.2, step: 0.01 }
    ],
    compute(v) {
      const As = Math.PI / 4 * (v.d - 0.9382 * v.P) ** 2;
      const F = v.ratio * v.grade * As; // N
      const T = v.K * F * (v.d / 1000); // N·m
      return [
        { label: '螺纹应力截面积 As', value: As, unit: 'mm²', digits: 1 },
        { label: '预估预紧力 F₀', value: F / 1000, unit: 'kN', digits: 2 },
        { label: '预估拧紧力矩 T', value: T, unit: 'N·m', accent: true, digits: 1 }
      ];
    },
    note: '简化估算，未区分扭矩法/转角法、润滑状态和摩擦系数；重要螺栓连接应按 GB/T 16823 等标准并结合试验或扭矩-预紧力曲线确定。'
  },

  bearing: {
    formula: 'L10 = (C/P)^ε（百万转）；Lh = 10⁶/(60n)·L10。',
    fields: [
      { key: 'model', label: '从 62 系列带入额定载荷', type: 'select', value: 'custom', options:
        [['custom', '手动输入 C']].concat(Object.keys(window.BEARING_62 || {}).map(k => [k, k]))
      },
      { key: 'C', label: '基本额定动载荷 C（选手动时生效）', unit: 'kN', value: 25 },
      { key: 'P', label: '当量动载荷 P', unit: 'kN', value: 5 },
      { key: 'n', label: '转速 n', unit: 'r/min', value: 1450 },
      { key: 'eps', label: '轴承类型（寿命指数）', type: 'select', value: 3, options: [
        [3, '球轴承 ε=3'], [10 / 3, '滚子轴承 ε=10/3']
      ]}
    ],
    compute(v) {
      if (!(v.P > 0) || !(v.n > 0)) return [];
      let C = v.C;
      let model = null;
      if (v.model && v.model !== 'custom' && window.BEARING_62 && window.BEARING_62[v.model]) {
        C = window.BEARING_62[v.model][3];
        model = v.model;
      }
      const L10 = (C / v.P) ** v.eps;
      const Lh = 1e6 / (60 * v.n) * L10;
      const out = [];
      if (model) out.push({ label: '选用型号', value: model + '（C=' + C + ' kN）', digits: 0 });
      out.push(
        { label: '额定寿命 L10', value: L10, unit: '10⁶ 转', digits: 1 },
        { label: '额定寿命 Lh', value: Lh, unit: '小时', accent: true, digits: 0 }
      );
      return out;
    },
    note: '选择 62 系列型号后自动采用样本 C 值（Timken 摘录，不同厂家略有差异）；未计入温度、载荷、可靠性和润滑修正，P 需按 X、Y 系数计算。'
  },

  spring: {
    formula: 'k = G·d⁴ / (8·D³·n)',
    fields: [
      { key: 'G', label: '切变模量 G', unit: 'MPa', value: 79000 },
      { key: 'd', label: '簧丝直径 d', unit: 'mm', value: 2 },
      { key: 'D', label: '弹簧中径 D', unit: 'mm', value: 16 },
      { key: 'n', label: '有效圈数 n', value: 8, step: 0.5 }
    ],
    compute(v) {
      const k = v.G * v.d ** 4 / (8 * v.D ** 3 * v.n);
      return [{ label: '弹簧刚度 k', value: k, unit: 'N/mm', accent: true, digits: 2 }];
    },
    note: '适用于圆柱螺旋压缩/拉伸弹簧的线性段；未考虑旋绕比、初拉力、疲劳、压并高度和端部结构影响。'
  },

  cylinder: {
    formula: '伸出 F₁ = p·πD²/4；缩回 F₂ = p·π(D²−d²)/4。',
    fields: [
      { key: 'p', label: '工作压力 p', unit: 'MPa', value: 0.5, step: 0.1 },
      { key: 'D', label: '缸径 D', unit: 'mm', value: 50 },
      { key: 'd', label: '活塞杆径 d', unit: 'mm', value: 20 }
    ],
    compute(v) {
      const f1 = v.p * Math.PI * v.D ** 2 / 4; // MPa*mm² = N
      const f2 = v.p * Math.PI * (v.D ** 2 - v.d ** 2) / 4;
      return [
        { label: '理论伸出推力', value: f1 / 1000, unit: 'kN', accent: true, digits: 2 },
        { label: '理论缩回拉力', value: f2 / 1000, unit: 'kN', digits: 2 }
      ];
    },
    note: '为理论静推力，未计背压、密封摩擦、管路压降和负载率；气动系统实际输出通常按负载率 β 折减。'
  },

  transmission: {
    formula: 'i = n₁/n₂；T = 9550·P/n；T₂ = 9550·P/n₂·η。',
    fields: [
      { key: 'P', label: '电机功率 P', unit: 'kW', value: 7.5 },
      { key: 'n1', label: '电机额定转速 n₁', unit: 'r/min', value: 1440 },
      { key: 'n2', label: '输出转速 n₂', unit: 'r/min', value: 144 },
      { key: 'eta', label: '传动效率 η', value: 0.95, step: 0.01, min: 0, max: 1 }
    ],
    compute(v) {
      const i = v.n1 / v.n2;
      const t1 = 9550 * v.P / v.n1;
      const t2 = 9550 * v.P / v.n2 * v.eta;
      return [
        { label: '减速比 i', value: i, digits: 2 },
        { label: '电机额定扭矩', value: t1, unit: 'N·m', digits: 1 },
        { label: '输出轴扭矩（含效率）', value: t2, unit: 'N·m', accent: true, digits: 1 }
      ];
    },
    note: '适用于恒功率近似换算；实际选型还要考虑服务系数、启动扭矩、减速机额定热功率和工况系数。'
  },

  belt: {
    formula: 'i ≈ D₂/D₁；n₂ ≈ n₁D₁/D₂；v = πD₁n₁/60000。',
    fields: [
      { key: 'n1', label: '小轮转速 n₁', unit: 'r/min', value: 1440 },
      { key: 'D1', label: '小带轮基准直径 D₁', unit: 'mm', value: 100 },
      { key: 'D2', label: '大带轮基准直径 D₂', unit: 'mm', value: 300 }
    ],
    compute(v) {
      const i = v.D2 / v.D1;
      const n2 = v.n1 * v.D1 / v.D2;
      const speed = Math.PI * v.D1 * v.n1 / 60000;
      return [
        { label: '传动比 i', value: i, digits: 2 },
        { label: '大轮转速 n₂', value: n2, unit: 'r/min', digits: 0 },
        { label: '带速 v', value: speed, unit: 'm/s', accent: true, digits: 2 }
      ];
    },
    note: '忽略弹性滑动和打滑率；V 带设计还需校验小轮包角、带长、根数、中心距和单根额定功率。'
  },

  key: {
    formula: '挤压应力 σp ≈ 2T·10³ / (d·k·l)，k ≈ h/2。',
    fields: [
      { key: 'T', label: '传递扭矩 T', unit: 'N·m', value: 100 },
      { key: 'd', label: '轴径 d', unit: 'mm', value: 40 },
      { key: 'h', label: '键高 h', unit: 'mm', value: 12 },
      { key: 'l', label: '键的工作长度 l', unit: 'mm', value: 50 }
    ],
    compute(v) {
      const k = v.h / 2;
      const sigma = 2 * v.T * 1000 / (v.d * k * v.l);
      return [
        { label: '键与毂接触高度 k', value: k, unit: 'mm', digits: 1 },
        { label: '挤压应力 σp', value: sigma, unit: 'MPa', accent: true, digits: 1 }
      ];
    },
    note: 'l 为有效工作长度：圆头 A 型平键通常取 l = L−b；许用挤压应力取决于轴、键、轮毂中较弱材料及是否冲击载荷，需查教材表。'
  },

  sheetmetal: {
    formula: '折弯展开补偿 BA = θπ/180 · (R + K·t)。',
    fields: [
      { key: 't', label: '板厚 t', unit: 'mm', value: 2 },
      { key: 'R', label: '内弯曲半径 R', unit: 'mm', value: 2 },
      { key: 'theta', label: '折弯角度 θ', unit: '°', value: 90 },
      { key: 'K', label: 'K 因子', value: 0.33, step: 0.01 }
    ],
    compute(v) {
      const ba = v.theta * Math.PI / 180 * (v.R + v.K * v.t);
      return [{ label: '折弯补偿量 BA', value: ba, unit: 'mm', accent: true, digits: 2 }];
    },
    note: 'K 因子与材料、半径/板厚比、折弯方式有关（常见约 0.3～0.5），批量生产前应用实际折弯试切件修正展开系数。'
  },

  // 公差配合：尺寸分段采用 GB/T 1800 常用分段（≤120 mm），偏差单位 μm。
  fit: {
    formula: '孔 H：EI=0，ES=+IT；轴偏差按代号查表。极限间隙 X=ES−ei、X=EI−es；负值即过盈。',
    fields: [
      { key: 'D', label: '公称尺寸 D', unit: 'mm', value: 25, min: 0 },
      { key: 'code', label: '配合代号（基孔制）', type: 'select', value: 'H7/g6', options: [
        ['H7/h6', 'H7/h6 小间隙定位'],
        ['H7/g6', 'H7/g6 滑动配合'],
        ['H7/f7', 'H7/f7 一般转动'],
        ['H7/k6', 'H7/k6 过渡定位'],
        ['H7/n6', 'H7/n6 较紧过渡'],
        ['H7/p7', 'H7/p7 小过盈压入'],
        ['H8/h7', 'H8/h7 低精度拆装']
      ]}
    ],
    compute(v) {
      if (!(v.D > 0) || v.D > 120) {
        return [{ label: '提示', value: '本工具当前支持 0＜D≤120 mm', digits: 0 }];
      }
      // 细尺寸分段上界：3,6,10,14,18,24,30,40,50,65,80,100,120
      const bounds = [3, 6, 10, 14, 18, 24, 30, 40, 50, 65, 80, 100, 120];
      const i = bounds.findIndex(b => v.D <= b);
      // 对应粗分段 IT6/IT7/IT8
      const itGroup = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7][i];
      const IT6 = [6, 8, 9, 11, 13, 16, 19, 22][itGroup];
      const IT7 = [10, 12, 15, 18, 21, 25, 30, 35][itGroup];
      const IT8 = [14, 18, 22, 27, 33, 39, 46, 54][itGroup];

      // 轴基本偏差（μm）。g/f 为上偏差 es；k/n 为 [es,ei]；p 存下偏差 ei。
      const gES = [-2, -4, -5, -6, -6, -7, -7, -9, -9, -10, -10, -12, -12];
      const fES = [-6, -10, -13, -16, -16, -20, -20, -25, -25, -30, -30, -36, -36];
      const k6 = [[6, 0], [9, 1], [10, 1], [12, 1], [12, 1], [15, 2], [15, 2],
                  [18, 2], [18, 2], [21, 2], [21, 2], [25, 3], [25, 3]];
      const n6 = [[10, 4], [16, 8], [19, 10], [23, 12], [23, 12], [28, 15], [28, 15],
                  [33, 17], [33, 17], [39, 20], [39, 20], [45, 23], [45, 23]];
      const pEI = [6, 12, 15, 18, 18, 22, 22, 26, 26, 32, 32, 37, 37];

      const [hole, shaft] = v.code.split('/');
      const holeIT = hole === 'H8' ? IT8 : IT7;
      const ES = holeIT, EI = 0;

      let es, ei, shaftIT;
      if (shaft === 'h6') { shaftIT = IT6; es = 0; ei = -IT6; }
      if (shaft === 'h7') { shaftIT = IT7; es = 0; ei = -IT7; }
      if (shaft === 'g6') { shaftIT = IT6; es = gES[i]; ei = es - IT6; }
      if (shaft === 'f7') { shaftIT = IT7; es = fES[i]; ei = es - IT7; }
      if (shaft === 'k6') { [es, ei] = k6[i]; shaftIT = IT6; }
      if (shaft === 'n6') { [es, ei] = n6[i]; shaftIT = IT6; }
      if (shaft === 'p7') { shaftIT = IT7; ei = pEI[i]; es = ei + IT7; }

      const xMax = ES - ei; // 最大间隙（正）或最小过盈（负）
      const xMin = EI - es; // 最小间隙（正）或最大过盈（负）
      let type = '过渡配合';
      if (xMin >= 0) type = '间隙配合';
      if (xMax <= 0) type = '过盈配合';

      const mm = u => (u >= 0 ? '+' : '') + (u / 1000).toFixed(3);
      return [
        { label: `孔 ${hole}`, value: `${mm(ES)} / ${mm(EI)}`, unit: 'mm', digits: 3 },
        { label: `轴 ${shaft}`, value: `${mm(es)} / ${mm(ei)}`, unit: 'mm', digits: 3 },
        { label: '极限值 A（ES−ei）', value: xMax, unit: 'μm', accent: true, digits: 0 },
        { label: '极限值 B（EI−es）', value: xMin, unit: 'μm', accent: true, digits: 0 },
        { label: '配合类型', value: type, digits: 0 }
      ];
    },
    note: '输出顺序为上偏差/下偏差，单位换算 1 μm=0.001 mm。A、B 为正表示间隙、为负表示过盈：间隙配合时分别是最大、最小间隙；过盈配合时分别是最小、最大过盈。数据按 GB/T 1800 常用分段整理，>120 mm 或特殊公差带请查标准原文。'
  },

  bearingCode: {
    formula: '基本代号：类型数字 + 尺寸系列 + 内径代号；00=10、01=12、02=15、03=17 mm，04 及以上×5。',
    fields: [
      { key: 'code', label: '轴承型号（可带后缀）', value: '6205-2RS' }
    ],
    compute(v) {
      const raw = String(v.code || '').trim().toUpperCase();
      const m = raw.match(/^(\d)(\d)(\d{2})/);
      if (!m) return [{ label: '无法识别', value: '请输入类似 6205 的型号', digits: 0 }];

      const typeMap = { '6': '深沟球轴承', '7': '角接触球轴承', '3': '圆锥滚子轴承', '5': '推力球轴承', 'N': '圆柱滚子轴承' };
      const boreCode = parseInt(m[3], 10);
      let d;
      if (boreCode === 0) d = 10;
      else if (boreCode === 1) d = 12;
      else if (boreCode === 2) d = 15;
      else if (boreCode === 3) d = 17;
      else d = boreCode * 5;

      // 62 系列尺寸与额定载荷统一放在 data-bearings.js。
      const base = m[0];
      const dim = (window.BEARING_62 || {})[base];

      const suffix = [];
      if (/2RS|DDU|LLU/.test(raw)) suffix.push('接触式橡胶密封圈（双侧）');
      if (/ZZ|2Z\b|ZZCM/.test(raw)) suffix.push('防尘盖（双侧，铁封）');
      if (/C3/.test(raw)) suffix.push('C3 径向游隙（大于普通组）');
      if (/P5/.test(raw)) suffix.push('P5 精度等级');
      if (/P4/.test(raw)) suffix.push('P4 高精度');
      if (/NR/.test(raw)) suffix.push('带止动环槽');

      const out = [
        { label: '轴承类型', value: typeMap[m[1]] || ('类型代号 ' + m[1]), digits: 0 },
        { label: '内径 d', value: d, unit: 'mm', accent: true, digits: 0 }
      ];
      if (dim) {
        out.push({ label: '外径 D', value: dim[1], unit: 'mm', digits: 0 });
        out.push({ label: '宽度 B', value: dim[2], unit: 'mm', digits: 0 });
        out.push({ label: '动载荷 C', value: dim[3], unit: 'kN', digits: 1 });
        out.push({ label: '静载荷 C₀', value: dim[4], unit: 'kN', digits: 1 });
      } else {
        out.push({ label: '外形尺寸', value: '查样本', digits: 0 });
      }
      out.push({ label: '后缀含义', value: suffix.length ? suffix.join('；') : '无常见后缀', digits: 0 });
      return out;
    },
    note: '数据为 6200～6211 的尺寸与额定载荷摘录（Timken 样本，厂家间略有差异）；极限转速和配合公差请查具体样本。内径代号规则适用于常用轴承，微型/重型及非标型号另有规定。'
  }
};
