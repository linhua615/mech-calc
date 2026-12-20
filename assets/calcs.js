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
  },

  axial: {
    formula: 'σ = F_N/A；ε = σ/E；ΔL = F_NL/(EA) = σL/E；n_s = σ_s/σ。',
    fields: [
      { key: 'F', label: '轴向力 F', unit: 'kN', value: 40 },
      { key: 'A', label: '横截面面积 A', unit: 'mm²', value: 314 },
      { key: 'L', label: '杆长 L', unit: 'mm', value: 500 },
      { key: 'E', label: '弹性模量 E', unit: 'GPa', value: 206 },
      { key: 'ys', label: '材料屈服强度 σs（选填，0 不校核）', unit: 'MPa', value: 235 }
    ],
    compute(v) {
      if (!(v.F > 0) || !(v.A > 0) || !(v.L > 0) || !(v.E > 0)) {
        return [{ label: '提示', value: '请输入大于 0 的力、面积、长度和弹性模量', digits: 0 }];
      }
      const sigma = v.F * 1000 / v.A;
      const E = v.E * 1000;
      const eps = sigma / E;
      const dL = sigma * v.L / E;
      const out = [
        { label: '工作正应力 σ', value: sigma, unit: 'MPa', accent: true, digits: 2 },
        { label: '轴向应变 ε', value: eps * 1e6, unit: 'με', digits: 1 },
        { label: '轴向变形 ΔL', value: dL, unit: 'mm', digits: 4 }
      ];
      if (v.ys > 0) out.push({ label: '屈服安全系数 n', value: v.ys / sigma, digits: 2 });
      return out;
    },
    note: '适用于均匀轴向拉压、应力未超过比例极限的线弹性阶段；孔槽、偏心载荷、应力集中和受压失稳需另行校核。'
  },

  torsion: {
    formula: 'Wt = πd³/16；Ip = πd⁴/32；τmax = T/Wt；φ = TL/(GIp)。',
    fields: [
      { key: 'T', label: '扭矩 T', unit: 'N·m', value: 200 },
      { key: 'd', label: '圆轴直径 d', unit: 'mm', value: 40 },
      { key: 'L', label: '轴段长度 L', unit: 'mm', value: 600 },
      { key: 'G', label: '切变模量 G', unit: 'GPa', value: 79 }
    ],
    compute(v) {
      if (!(v.T > 0) || !(v.d > 0) || !(v.L > 0) || !(v.G > 0)) {
        return [{ label: '提示', value: '请输入大于 0 的扭矩、直径、长度和切变模量', digits: 0 }];
      }
      const Wt = Math.PI * v.d ** 3 / 16;
      const Ip = Math.PI * v.d ** 4 / 32;
      const tau = v.T * 1000 / Wt;
      const phiRad = v.T * 1000 * v.L / (v.G * 1000 * Ip);
      return [
        { label: '抗扭截面系数 Wt', value: Wt, unit: 'mm³', digits: 1 },
        { label: '极惯性矩 Ip', value: Ip, unit: 'mm⁴', digits: 0 },
        { label: '最大切应力 τmax', value: tau, unit: 'MPa', accent: true, digits: 2 },
        { label: '总扭转角 φ', value: phiRad * 180 / Math.PI, unit: '°', digits: 3 },
        { label: '单位长度扭转角', value: phiRad * 1000 / v.L * 180 / Math.PI, unit: '°/m', digits: 3 }
      ];
    },
    note: '按实心圆截面、线弹性扭转公式计算；阶梯轴、空心轴、键槽削弱和弯扭组合载荷需分别处理。'
  },

  beam: {
    formula: 'Mmax=qL²/8；I=bh³/12；W=bh²/6；σmax=M/W；δmax≈5qL⁴/(384EI)。',
    fields: [
      { key: 'q', label: '均布载荷 q', unit: 'kN/m', value: 2 },
      { key: 'L', label: '跨度 L', unit: 'm', value: 2 },
      { key: 'b', label: '截面宽 b', unit: 'mm', value: 40 },
      { key: 'h', label: '截面高 h', unit: 'mm', value: 80 },
      { key: 'E', label: '弹性模量 E', unit: 'GPa', value: 206 }
    ],
    compute(v) {
      if (!(v.q > 0) || !(v.L > 0) || !(v.b > 0) || !(v.h > 0) || !(v.E > 0)) {
        return [{ label: '提示', value: '所有参数均需大于 0', digits: 0 }];
      }
      const f = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d) : '--';
      const M = v.q * v.L ** 2 / 8;
      const I = v.b * v.h ** 3 / 12;
      const W = v.b * v.h ** 2 / 6;
      const MNmm = M * 1e6;
      const sigma = MNmm / W;
      const qNmm = v.q; // 1 kN/m = 1 N/mm
      const Lmm = v.L * 1000;
      const ENmm2 = v.E * 1000; // 1 GPa = 1000 N/mm² = 1000 MPa
      const delta = 5 * qNmm * Lmm ** 4 / (384 * ENmm2 * I);
      const ratio = Lmm / delta;

      const steps = [
        {
          title: '统一单位',
          lines: [
            `q = ${f(v.q)} kN/m = ${f(qNmm, 3)} N/mm`,
            `L = ${f(v.L, 3)} m = ${f(Lmm, 0)} mm`,
            `E = ${f(v.E, 1)} GPa = ${f(ENmm2, 0)} N/mm²`
          ],
          result: '弯矩用 kN·m，截面和挠度计算统一到 mm、N、MPa。'
        },
        {
          title: '求最大弯矩',
          lines: [
            '均布载荷简支梁跨中最大弯矩：Mmax = qL²/8',
            `代入：Mmax = ${f(v.q)} × ${f(v.L)}² / 8 = ${f(M)} kN·m`
          ],
          result: `Mmax = ${f(M)} kN·m = ${f(MNmm, 0)} N·mm`
        },
        {
          title: '计算矩形截面几何量',
          lines: [
            '惯性矩：I = bh³/12',
            `I = ${f(v.b, 0)} × ${f(v.h, 0)}³ / 12 = ${f(I, 0)} mm⁴`,
            '抗弯截面系数：W = bh²/6',
            `W = ${f(v.b, 0)} × ${f(v.h, 0)}² / 6 = ${f(W, 1)} mm³`
          ]
        },
        {
          title: '计算最大弯曲正应力',
          lines: [
            '弯曲正应力：σmax = Mmax/W',
            `代入：σmax = ${f(MNmm, 0)} / ${f(W, 1)} N/mm²`
          ],
          result: `σmax ≈ ${f(sigma)} MPa`,
          note: '该应力为材料力学弹性弯曲最大正应力，未考虑剪力、局部承压、孔削弱和稳定问题。'
        },
        {
          title: '计算中点挠度与挠跨比',
          lines: [
            '均布载荷简支梁中点挠度：δmax ≈ 5qL⁴/(384EI)',
            `代入：δ = 5×${f(qNmm, 2)}×${f(Lmm, 0)}⁴ / (384×${f(ENmm2, 0)}×${f(I, 0)})`
          ],
          result: `δmax ≈ ${f(delta, 3)} mm；L/δ ≈ ${f(ratio, 0)}，即 δ/L ≈ 1/${f(ratio, 0)}`,
          note: '挠度公式适用于线弹性、小变形、等截面矩形梁和全跨均布载荷；是否满足刚度要求需对照具体设计规范或许用挠跨比。'
        }
      ];

      const outputs = [
        { label: '最大弯矩 Mmax', value: M, unit: 'kN·m', digits: 2 },
        { label: '惯性矩 I', value: I, unit: 'mm⁴', digits: 0 },
        { label: '抗弯截面系数 W', value: W, unit: 'mm³', digits: 1 },
        { label: '最大弯曲应力 σ', value: sigma, unit: 'MPa', accent: true, digits: 2 },
        { label: '中点挠度 δ', value: delta, unit: 'mm', accent: true, digits: 3 },
        { label: '挠跨比 L/δ', value: ratio, digits: 0 }
      ];
      outputs.steps = steps;
      return outputs;
    },
    note: '仅适用于矩形等截面简支梁、全跨均布载荷和线弹性小变形；工字钢、集中力、悬臂梁等需换用对应挠度公式。'
  },

  shearExtrude: {
    formula: 'Aτ=nπd²/4；τ=F/Aτ；Aj=d·t；σjy=F/Aj。',
    fields: [
      { key: 'F', label: '剪切载荷 F', unit: 'kN', value: 12 },
      { key: 'd', label: '销/钉直径 d', unit: 'mm', value: 10 },
      { key: 'n', label: '剪切面数 n', type: 'select', value: 1, options: [[1, '单剪'], [2, '双剪']] },
      { key: 't', label: '挤压接触厚度 t', unit: 'mm', value: 8 }
    ],
    compute(v) {
      if (!(v.F > 0) || !(v.d > 0) || !(v.t > 0)) {
        return [{ label: '提示', value: '请输入大于 0 的载荷、直径和厚度', digits: 0 }];
      }
      const As = v.n * Math.PI * v.d ** 2 / 4;
      const Aj = v.d * v.t;
      return [
        { label: '总剪切面积 Aτ', value: As, unit: 'mm²', digits: 1 },
        { label: '剪切应力 τ', value: v.F * 1000 / As, unit: 'MPa', accent: true, digits: 2 },
        { label: '挤压面积 Aj', value: Aj, unit: 'mm²', digits: 1 },
        { label: '挤压应力 σjy', value: v.F * 1000 / Aj, unit: 'MPa', accent: true, digits: 2 }
      ];
    },
    note: '挤压厚度取较弱接触件的有效厚度；若多个零件厚度不同，应分别校核。许用应力按连接材料和载荷性质查教材或标准。'
  },

  column: {
    formula: 'i=d/4；λ=μL/i；σcr=π²E/λ²；Fcr=σcrA；nst=Fcr/F。',
    fields: [
      { key: 'F', label: '工作压力 F', unit: 'kN', value: 20 },
      { key: 'L', label: '杆长 L', unit: 'm', value: 1.2 },
      { key: 'mu', label: '长度系数 μ', type: 'select', value: 1, options: [
        [0.5, '两端固定 0.5'], [0.7, '一端固定一端铰支 0.7'],
        [1, '两端铰支 1.0'], [2, '一端固定一端自由 2.0']
      ]},
      { key: 'd', label: '圆截面直径 d', unit: 'mm', value: 30 },
      { key: 'E', label: '弹性模量 E', unit: 'GPa', value: 206 }
    ],
    compute(v) {
      if (!(v.F > 0) || !(v.L > 0) || !(v.d > 0) || !(v.E > 0)) {
        return [{ label: '提示', value: '请输入大于 0 的参数', digits: 0 }];
      }
      const A = Math.PI * v.d ** 2 / 4;
      const i = v.d / 4;
      const lambda = v.mu * v.L * 1000 / i;
      const sigmaCr = Math.PI ** 2 * v.E * 1000 / lambda ** 2;
      const Fcr = sigmaCr * A / 1000;
      return [
        { label: '长细比 λ', value: lambda, digits: 1 },
        { label: '临界应力 σcr', value: sigmaCr, unit: 'MPa', digits: 1 },
        { label: '欧拉临界力 Fcr', value: Fcr, unit: 'kN', accent: true, digits: 1 },
        { label: '稳定安全系数', value: Fcr / v.F, accent: true, digits: 2 }
      ];
    },
    note: '欧拉公式只适用于大柔度杆；中、小柔度杆需采用经验公式或弹塑性屈曲方法，不能仅凭该结果判定安全。'
  },

  gearForce: {
    formula: 'Ft=2T/d1；Fr=Ft·tanα；Fn=Ft/cosα。',
    fields: [
      { key: 'T', label: '小齿轮转矩 T', unit: 'N·m', value: 80 },
      { key: 'd1', label: '小齿轮分度圆直径 d1', unit: 'mm', value: 80 },
      { key: 'alpha', label: '压力角 α', type: 'select', value: 20, options: [[20, '20°'], [14.5, '14.5°']] }
    ],
    compute(v) {
      if (!(v.T > 0) || !(v.d1 > 0)) {
        return [{ label: '提示', value: '转矩和分度圆直径需大于 0', digits: 0 }];
      }
      const a = v.alpha * Math.PI / 180;
      const Ft = 2 * v.T * 1000 / v.d1;
      return [
        { label: '圆周力 Ft', value: Ft, unit: 'N', accent: true, digits: 1 },
        { label: '径向力 Fr', value: Ft * Math.tan(a), unit: 'N', digits: 1 },
        { label: '法向力 Fn', value: Ft / Math.cos(a), unit: 'N', digits: 1 }
      ];
    },
    note: '按标准直齿圆柱齿轮、转矩作用在小齿轮上计算；斜齿轮、锥齿轮和考虑摩擦时需使用对应受力公式。'
  },

  headLoss: {
    formula: 'v=Q/A；hf=(λL/d+ΣK)v²/(2g)；Δp=ρghf。',
    fields: [
      { key: 'Q', label: '流量 Q', unit: 'm³/h', value: 6 },
      { key: 'd', label: '管内径 d', unit: 'mm', value: 50 },
      { key: 'L', label: '管长 L', unit: 'm', value: 30 },
      { key: 'lambda', label: '沿程阻力系数 λ', value: 0.03, step: 0.001 },
      { key: 'K', label: '局部阻力系数之和 ΣK', value: 2.5, step: 0.1 },
      { key: 'rho', label: '流体密度 ρ', unit: 'kg/m³', value: 1000 }
    ],
    compute(v) {
      if (!(v.Q > 0) || !(v.d > 0) || !(v.L > 0) || !(v.lambda > 0)) {
        return [{ label: '提示', value: '流量、管径、管长和 λ 需大于 0', digits: 0 }];
      }
      const q = v.Q / 3600;
      const area = Math.PI * (v.d / 1000) ** 2 / 4;
      const speed = q / area;
      const hf = (v.lambda * v.L / (v.d / 1000) + (v.K || 0)) * speed ** 2 / (2 * 9.81);
      const dp = v.rho * 9.81 * hf / 1000;
      return [
        { label: '管内流速 v', value: speed, unit: 'm/s', digits: 2 },
        { label: '水头损失 hf', value: hf, unit: 'm', accent: true, digits: 2 },
        { label: '压力损失 Δp', value: dp, unit: 'kPa', accent: true, digits: 1 }
      ];
    },
    note: 'λ 需根据雷诺数、管壁粗糙度和流动状态由莫迪图或经验公式确定；本工具不自动判别层流/湍流，局部构件应逐项累计 K。'
  },

  pumpPower: {
    formula: 'Pe=ρgQH/1000；Pshaft=Pe/η。',
    fields: [
      { key: 'Q', label: '流量 Q', unit: 'm³/h', value: 20 },
      { key: 'H', label: '扬程 H', unit: 'm', value: 25 },
      { key: 'rho', label: '介质密度 ρ', unit: 'kg/m³', value: 1000 },
      { key: 'eta', label: '泵效率 η', value: 0.72, step: 0.01, min: 0.01, max: 1 }
    ],
    compute(v) {
      if (!(v.Q > 0) || !(v.H > 0) || !(v.eta > 0)) {
        return [{ label: '提示', value: '流量、扬程和效率需大于 0', digits: 0 }];
      }
      const hydraulic = v.rho * 9.81 * (v.Q / 3600) * v.H / 1000;
      return [
        { label: '有效水力功率 Pe', value: hydraulic, unit: 'kW', digits: 2 },
        { label: '泵轴功率', value: hydraulic / v.eta, unit: 'kW', accent: true, digits: 2 },
        { label: '建议电机功率（约1.15倍）', value: hydraulic / v.eta * 1.15, unit: 'kW', digits: 2 }
      ];
    },
    note: '电机裕量仅为初估；实际选型还要考虑泵特性曲线、汽蚀余量、电机标准功率档、传动效率和启动方式。'
  },

  idealGas: {
    formula: 'PV=nRT，R=8.314 kPa·L/(mol·K)；温度使用开尔文。',
    fields: [
      { key: 'target', label: '要求解的量', type: 'select', value: 'P', options: [
        ['P', '压力 P'], ['V', '体积 V'], ['n', '物质的量 n'], ['T', '温度 T']
      ]},
      { key: 'P', label: '压力 P（求 P 时可填 0）', unit: 'kPa', value: 101.325 },
      { key: 'V', label: '体积 V（求 V 时可填 0）', unit: 'L', value: 22.4 },
      { key: 'n', label: '物质的量 n（求 n 时可填 0）', unit: 'mol', value: 1 },
      { key: 'T', label: '温度 T（求 T 时可填 0）', unit: '°C', value: 0 }
    ],
    compute(v) {
      const R = 8.314;
      const TK = v.T + 273.15;
      let out;
      if (v.target === 'P') {
        if (!(v.V > 0) || !(v.n > 0) || !(TK > 0)) return [{ label: '提示', value: '请提供有效的 V、n 和 T', digits: 0 }];
        out = { label: '压力 P', value: v.n * R * TK / v.V, unit: 'kPa', accent: true, digits: 2 };
      } else if (v.target === 'V') {
        if (!(v.P > 0) || !(v.n > 0) || !(TK > 0)) return [{ label: '提示', value: '请提供有效的 P、n 和 T', digits: 0 }];
        out = { label: '体积 V', value: v.n * R * TK / v.P, unit: 'L', accent: true, digits: 2 };
      } else if (v.target === 'n') {
        if (!(v.P > 0) || !(v.V > 0) || !(TK > 0)) return [{ label: '提示', value: '请提供有效的 P、V 和 T', digits: 0 }];
        out = { label: '物质的量 n', value: v.P * v.V / (R * TK), unit: 'mol', accent: true, digits: 3 };
      } else {
        if (!(v.P > 0) || !(v.V > 0) || !(v.n > 0)) return [{ label: '提示', value: '请提供有效的 P、V 和 n', digits: 0 }];
        const K = v.P * v.V / (v.n * R);
        return [
          { label: '温度 T', value: K - 273.15, unit: '°C', accent: true, digits: 2 },
          { label: '热力学温度', value: K, unit: 'K', digits: 2 }
        ];
      }
      return [out];
    },
    note: '适用于低压、高温下近似理想气体；高压、低温、相变或真实气体需使用压缩因子或实际气体状态方程。'
  },

  carnot: {
    formula: 'ηC=1−Tc/Th；W=ηC·Qh。温度必须使用开尔文。',
    fields: [
      { key: 'th', label: '高温热源温度', unit: '°C', value: 500 },
      { key: 'tc', label: '低温热源温度', unit: '°C', value: 20 },
      { key: 'qh', label: '高温侧输入热功率 Qh（选填）', unit: 'kW', value: 100 }
    ],
    compute(v) {
      const Th = v.th + 273.15;
      const Tc = v.tc + 273.15;
      if (!(Th > Tc) || Tc <= 0) {
        return [{ label: '提示', value: '高温热源必须高于低温热源，且温度不能低于绝对零度', digits: 0 }];
      }
      const eta = 1 - Tc / Th;
      const out = [
        { label: '卡诺热效率 ηC', value: eta * 100, unit: '%', accent: true, digits: 2 },
        { label: '冷热源温差', value: Th - Tc, unit: 'K', digits: 1 }
      ];
      if (v.qh > 0) {
        out.push({ label: '理论输出功率', value: eta * v.qh, unit: 'kW', accent: true, digits: 2 });
        out.push({ label: '排向低温热源功率', value: (1 - eta) * v.qh, unit: 'kW', digits: 2 });
      }
      return out;
    },
    note: '卡诺效率是同温限内热机效率的理论上限，不代表实际内燃机、汽轮机或制冷循环效率。'
  },

  conduction: {
    formula: 'R=δ/(λA)；Q=ΔT/R=λAΔT/δ；q=Q/A。',
    fields: [
      { key: 'lambda', label: '导热系数 λ', unit: 'W/(m·K)', value: 45 },
      { key: 'delta', label: '壁厚 δ', unit: 'mm', value: 10 },
      { key: 'A', label: '传热面积 A', unit: 'm²', value: 1 },
      { key: 'dT', label: '两侧温差 ΔT', unit: 'K', value: 60 }
    ],
    compute(v) {
      if (!(v.lambda > 0) || !(v.delta > 0) || !(v.A > 0)) {
        return [{ label: '提示', value: '导热系数、壁厚和面积需大于 0', digits: 0 }];
      }
      const thickness = v.delta / 1000;
      const R = thickness / (v.lambda * v.A);
      const Q = v.dT / R;
      return [
        { label: '导热热阻 R', value: R, unit: 'K/W', digits: 5 },
        { label: '导热量 Q', value: Q, unit: 'W', accent: true, digits: 1 },
        { label: '热流密度 q', value: Q / v.A, unit: 'W/m²', digits: 1 }
      ];
    },
    note: '适用于稳态、一维、单层平壁且导热系数近似常数；多层壁、圆筒壁、对流和辐射换热需另加对应热阻。'
  },

  ohm: {
    formula: 'U=IR；P=UI=I²R=U²/R。输入任意两个有效量即可。',
    fields: [
      { key: 'U', label: '电压 U（未知填 0）', unit: 'V', value: 12 },
      { key: 'I', label: '电流 I（未知填 0）', unit: 'A', value: 2 },
      { key: 'R', label: '电阻 R（未知填 0）', unit: 'Ω', value: 0 }
    ],
    compute(v) {
      let { U, I, R } = v;
      const known = [U > 0, I > 0, R > 0].filter(Boolean).length;
      if (known < 2) return [{ label: '提示', value: '请至少填写 U、I、R 中的两个量', digits: 0 }];
      if (!(U > 0) && I > 0 && R > 0) U = I * R;
      if (!(I > 0) && U > 0 && R > 0) I = U / R;
      if (!(R > 0) && U > 0 && I > 0) R = U / I;
      const P = U * I;
      return [
        { label: '电压 U', value: U, unit: 'V', digits: 2 },
        { label: '电流 I', value: I, unit: 'A', digits: 3 },
        { label: '电阻 R', value: R, unit: 'Ω', accent: true, digits: 2 },
        { label: '直流功率 P', value: P, unit: 'W', accent: true, digits: 2 }
      ];
    },
    note: '仅适用于线性直流电阻电路；交流电路还需考虑功率因数、电抗、三相接法和有效值/峰值换算。'
  }
};

/* ============================================================
   高频计算器分步讲解增强：只追加展示步骤，不改变原输出数值。
   ============================================================ */
(function () {
  const f = (x, d = 2) => Number.isFinite(Number(x)) ? Number(x).toFixed(d) : '--';
  const S = (title, lines, result, note) => {
    const step = { title, lines: Array.isArray(lines) ? lines : [lines] };
    if (result) step.result = result;
    if (note) step.note = note;
    return step;
  };
  const row = (out, key) => out.find(x => String(x.label).includes(key));

  function attach(id, builder) {
    const def = window.CALCS[id];
    if (!def || typeof def.compute !== 'function') return;
    const original = def.compute;
    def.compute = function (values) {
      const out = original.call(this, values);
      if (!Array.isArray(out) || !out.length || String(out[0].label).includes('提示')) return out;
      try {
        const steps = builder(values, out);
        if (Array.isArray(steps) && steps.length) out.steps = steps;
      } catch (_) {
        // 分步讲解是增强功能；即使拼装失败，也不能影响主结果。
      }
      return out;
    };
  }

  attach('shaft', v => {
    const d0 = v.A0 * Math.cbrt(v.P / v.n);
    const d1 = d0 * (1 + v.key);
    return [
      S('确定估算条件', [
        `传递功率 P = ${f(v.P)} kW，转速 n = ${f(v.n, 0)} r/min`,
        `材料系数 A0 = ${f(v.A0, 0)}；键槽修正系数 = ${f(1 + v.key, 2)}`
      ]),
      S('计算理论最小直径', [
        '初估公式：d0 = A0 · ³√(P/n)',
        `代入：d0 = ${f(v.A0, 0)} × ³√(${f(v.P)}/${f(v.n, 0)})`
      ], `d0 ≈ ${f(d0)} mm`),
      S('键槽修正并圆整', [
        `d1 = d0 × (1 + 键槽修正) = ${f(d0)} × ${f(1 + v.key, 2)}`,
        '结构设计中通常向上取整，并进一步匹配标准直径系列。'
      ], `建议取 d ≥ ${Math.ceil(d1)} mm`, '该结果只用于最初方案估算，不能替代弯扭组合强度、刚度和临界转速校核。')
    ];
  });

  attach('gear', v => {
    const a = v.alpha * Math.PI / 180;
    const d1 = v.m * v.z1;
    const d2 = v.m * v.z2;
    const center = v.m * (v.z1 + v.z2) / 2;
    return [
      S('计算传动比', [
        'i = z2/z1',
        `i = ${f(v.z2, 0)}/${f(v.z1, 0)} = ${f(v.z2 / v.z1, 3)}`
      ]),
      S('计算分度圆与中心距', [
        `小轮分度圆：d1 = mz1 = ${f(v.m)}×${f(v.z1, 0)} = ${f(d1)} mm`,
        `大轮分度圆：d2 = mz2 = ${f(v.m)}×${f(v.z2, 0)} = ${f(d2)} mm`,
        `中心距：a = m(z1+z2)/2 = ${f(center)} mm`
      ], `a ≈ ${f(center)} mm`),
      S('计算齿顶、齿根和基圆', [
        `齿顶圆：da = d + 2m；齿根圆：df = d − 2.5m`,
        `基圆：db = d·cosα，α = ${f(v.alpha, 1)}°`
      ], '完整数值见右侧结果卡。', '适用于标准直齿圆柱齿轮；变位、斜齿和锥齿轮需要使用对应公式。')
    ];
  });

  attach('bolt', v => {
    const As = Math.PI / 4 * (v.d - 0.9382 * v.P) ** 2;
    const F = v.ratio * v.grade * As;
    const T = v.K * F * (v.d / 1000);
    return [
      S('计算螺纹应力截面积', [
        'As ≈ π/4·(d − 0.9382P)²',
        `As ≈ ${f(As, 1)} mm²`
      ]),
      S('按屈服比例估算预紧力', [
        `F0 = 预紧比例 × 屈服强度 × As`,
        `F0 = ${f(v.ratio, 2)} × ${f(v.grade, 0)} × ${f(As, 1)} N`
      ], `F0 ≈ ${f(F / 1000, 2)} kN`),
      S('估算拧紧力矩', [
        'T ≈ K·F0·d，注意 d 要由 mm 换算为 m。',
        `T ≈ ${f(v.K, 2)} × ${f(F, 0)} × ${f(v.d / 1000, 3)}`
      ], `T ≈ ${f(T, 1)} N·m`, '未考虑润滑状态、摩擦系数离散、扭矩法/转角法差异和被连接件刚度，重要连接应按工艺试验确定。')
    ];
  });

  attach('bearing', (v, out) => {
    let C = v.C;
    let model = null;
    if (v.model && v.model !== 'custom' && window.BEARING_62 && window.BEARING_62[v.model]) {
      C = window.BEARING_62[v.model][3];
      model = v.model;
    }
    const L10 = (C / v.P) ** v.eps;
    const Lh = 1e6 / (60 * v.n) * L10;
    return [
      S('确定额定动载荷', [
        model ? `选择 ${model}，样本额定动载荷 C ≈ ${f(C, 1)} kN。` : `手动输入 C = ${f(C, 1)} kN。`,
        `当量动载荷 P = ${f(v.P, 1)} kN；寿命指数 ε = ${f(v.eps, 2)}。`
      ]),
      S('计算基本额定寿命', [
        'L10 = (C/P)^ε，单位为 10⁶ 转。',
        `L10 = (${f(C, 1)}/${f(v.P, 1)})^${f(v.eps, 2)}`
      ], `L10 ≈ ${f(L10, 1)} ×10⁶ 转`),
      S('换算为小时寿命', [
        'Lh = 10⁶/(60n)·L10',
        `Lh = 10⁶/(60×${f(v.n, 0)})×${f(L10, 1)}`
      ], `Lh ≈ ${f(Lh, 0)} h`, '未计入温度、可靠性、载荷冲击、润滑和寿命修正；P 本身还需由径向/轴向载荷按 X、Y 系数求出。')
    ];
  });

  attach('fit', (v, out) => {
    const hole = row(out, '孔')?.value || '--';
    const shaft = row(out, '轴')?.value || '--';
    const xMax = row(out, '极限值 A')?.value;
    const xMin = row(out, '极限值 B')?.value;
    const type = row(out, '配合类型')?.value || '';
    return [
      S('读取孔、轴偏差', [
        `配合代号：${v.code}`,
        `孔偏差（上/下）：${hole} mm`,
        `轴偏差（上/下）：${shaft} mm`
      ], '1 μm = 0.001 mm。'),
      S('计算极限间隙或过盈', [
        'Xmax = ES − ei',
        `Xmax = ${f(xMax, 0)} μm`,
        'Xmin = EI − es',
        `Xmin = ${f(xMin, 0)} μm`
      ]),
      S('判断配合性质', [
        xMin >= 0 ? 'Xmin ≥ 0，说明最紧状态仍有间隙，属于间隙配合。' :
        xMax <= 0 ? 'Xmax ≤ 0，说明最松状态仍为过盈，属于过盈配合。' :
        '两个极限值一正一负，说明可能出现间隙，也可能出现过盈，属于过渡配合。'
      ], type ? `判定：${type}` : '', '实际选用还要结合装配方法、温升、载荷、同轴度和加工经济性；重要配合应核对完整公差标准。')
    ];
  });

  attach('axial', v => {
    const E = v.E * 1000;
    const sigma = v.F * 1000 / v.A;
    const eps = sigma / E;
    const dL = sigma * v.L / E;
    const steps = [
      S('统一单位并计算应力', [
        `F = ${f(v.F)} kN = ${f(v.F * 1000, 0)} N`,
        `E = ${f(v.E)} GPa = ${f(E, 0)} MPa（N/mm²）`,
        'σ = F/A'
      ], `σ ≈ ${f(sigma)} MPa`),
      S('计算应变与变形', [
        `ε = σ/E = ${f(sigma)}/${f(E, 0)} = ${f(eps, 6)}`,
        `ΔL = σL/E = ${f(sigma)}×${f(v.L, 0)}/${f(E, 0)}`
      ], `ΔL ≈ ${f(dL, 4)} mm；ε ≈ ${f(eps * 1e6, 1)} με`)
    ];
    if (v.ys > 0) {
      steps.push(S('屈服安全系数', [
        'n = σs/σ',
        `n = ${f(v.ys, 0)}/${f(sigma)}`
      ], `n ≈ ${f(v.ys / sigma, 2)}`, '安全系数是否足够取决于材料、载荷性质和设计规范；受压杆还需额外校核失稳。'));
    }
    return steps;
  });

  attach('torsion', v => {
    const Wt = Math.PI * v.d ** 3 / 16;
    const Ip = Math.PI * v.d ** 4 / 32;
    const tau = v.T * 1000 / Wt;
    const phi = v.T * 1000 * v.L / (v.G * 1000 * Ip);
    return [
      S('计算圆截面几何量', [
        `Wt = πd³/16 ≈ ${f(Wt, 1)} mm³`,
        `Ip = πd⁴/32 ≈ ${f(Ip, 0)} mm⁴`
      ]),
      S('计算最大切应力', [
        'τmax = T/Wt，T 需由 N·m 换算为 N·mm。',
        `τmax = ${f(v.T * 1000, 0)}/${f(Wt, 1)}`
      ], `τmax ≈ ${f(tau)} MPa`),
      S('计算扭转角', [
        'φ = TL/(GIp)，结果先为弧度。',
        `φ ≈ ${f(phi, 5)} rad = ${f(phi * 180 / Math.PI, 3)}°`
      ], `单位长度扭转角 ≈ ${f(phi * 1000 / v.L * 180 / Math.PI, 3)} °/m`, '适用于实心圆轴弹性扭转；阶梯轴、键槽、空心截面和弯扭组合需另行处理。')
    ];
  });

  attach('column', v => {
    const A = Math.PI * v.d ** 2 / 4;
    const i = v.d / 4;
    const lambda = v.mu * v.L * 1000 / i;
    const sigmaCr = Math.PI ** 2 * v.E * 1000 / lambda ** 2;
    const Fcr = sigmaCr * A / 1000;
    return [
      S('计算截面与回转半径', [
        `A = πd²/4 ≈ ${f(A, 1)} mm²`,
        `圆截面回转半径 i = d/4 = ${f(i, 2)} mm`
      ]),
      S('计算长细比', [
        'λ = μL/i，L 需换算为 mm。',
        `λ = ${f(v.mu, 1)}×${f(v.L * 1000, 0)}/${f(i, 2)}`
      ], `λ ≈ ${f(lambda, 1)}`),
      S('计算欧拉临界力', [
        `σcr = π²E/λ² ≈ ${f(sigmaCr, 1)} MPa`,
        `Fcr = σcrA/1000 ≈ ${f(Fcr, 1)} kN`
      ], `稳定安全系数 ≈ ${f(Fcr / v.F, 2)}`, '欧拉公式只适用于大柔度弹性杆；中小柔度杆、非圆截面和偏心载荷不能直接套用。')
    ];
  });

  attach('gearForce', v => {
    const a = v.alpha * Math.PI / 180;
    const Ft = 2 * v.T * 1000 / v.d1;
    const Fr = Ft * Math.tan(a);
    const Fn = Ft / Math.cos(a);
    return [
      S('计算圆周力', [
        '转矩 T 换算为 N·mm：Ft = 2T/d1。',
        `Ft = 2×${f(v.T * 1000, 0)}/${f(v.d1, 1)}`
      ], `Ft ≈ ${f(Ft, 1)} N`),
      S('分解径向力和法向力', [
        `Fr = Ft·tanα = ${f(Ft, 1)}×tan(${f(v.alpha, 1)}°)`,
        `Fn = Ft/cosα`
      ], `Fr ≈ ${f(Fr, 1)} N；Fn ≈ ${f(Fn, 1)} N`, '适用于标准直齿圆柱齿轮且转矩作用在该齿轮上；斜齿轮存在轴向力，锥齿轮方向关系也不同。')
    ];
  });

  attach('pumpPower', v => {
    const q = v.Q / 3600;
    const Pe = v.rho * 9.81 * q * v.H / 1000;
    const shaft = Pe / v.eta;
    return [
      S('换算流量单位', [
        `Q = ${f(v.Q, 1)} m³/h = ${f(q, 4)} m³/s`
      ]),
      S('计算有效水力功率', [
        'Pe = ρgQH/1000',
        `Pe = ${f(v.rho, 0)}×9.81×${f(q, 4)}×${f(v.H, 1)}/1000`
      ], `Pe ≈ ${f(Pe, 2)} kW`),
      S('计入泵效率和电机裕量', [
        `泵轴功率 = Pe/η = ${f(Pe, 2)}/${f(v.eta, 2)}`,
        '建议电机功率按约 1.15 倍轴功率初估。'
      ], `轴功率 ≈ ${f(shaft, 2)} kW；电机初估 ≈ ${f(shaft * 1.15, 2)} kW`, '实际电机选型要匹配标准功率档、泵特性曲线、汽蚀余量、传动方式和启动条件。')
    ];
  });
})();
