// 查询与选型类页面内容。表格为常用摘录，正式设计以现行国标和厂家样本为准。
window.GUIDES = {

  fits: `
    <span class="tag-warn">常用配合摘录，具体公差值请查 GB/T 1800、GB/T 1801。</span>
    <h3>基孔制常用配合怎么选</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>配合代号</th><th>类型</th><th>典型场合</th></tr></thead>
      <tbody>
        <tr><td>H7/h6</td><td>间隙（很小）</td><td>定心要求较高、需经常拆装的定位配合，如滑动齿轮、法兰止口。</td></tr>
        <tr><td>H7/g6</td><td>间隙</td><td>能相对运动的精密滑动配合，如导向轴、滑动轴承处。</td></tr>
        <tr><td>H7/f7</td><td>间隙</td><td>一般转动配合，普通滑动轴承、泵与电机轴伸处。</td></tr>
        <tr><td>H7/k6</td><td>过渡</td><td>定位精度高、需拆卸的连接，如齿轮、带轮与轴的配合。</td></tr>
        <tr><td>H7/n6</td><td>过渡（偏紧）</td><td>对中要求高、较少拆卸，如联轴器、定位销孔。</td></tr>
        <tr><td>H7/p7</td><td>小过盈</td><td>靠过盈传递较小扭矩或需压入的衬套、齿圈。</td></tr>
        <tr><td>H7/s6</td><td>中等过盈</td><td>永久或很少拆卸的连接，传递较大载荷，需压装或热装。</td></tr>
      </tbody>
    </table></div>
    <h3>选择思路</h3>
    <ul>
      <li>有相对转动或滑动 → 间隙配合（f、g、h）。</li>
      <li>要求精确定心且可拆装 → 过渡配合（k、n），并配合键传递扭矩。</li>
      <li>不常拆装、靠过盈传力 → 过盈配合（p、s、u），需校核压装力和包容件强度。</li>
      <li>优先采用基孔制；与标准件（轴承外圈、销）配合时采用基轴制。</li>
    </ul>`,

  roughness: `
    <span class="tag-warn">经验对照，实际取决于机床、刀具、材料和热处理。</span>
    <h3>常用 Ra 值与加工方法</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>Ra (μm)</th><th>常见加工方法</th><th>典型应用</th></tr></thead>
      <tbody>
        <tr><td>50 / 25</td><td>粗车、粗铣、粗刨、钻孔</td><td>非配合面、底面、钻孔。</td></tr>
        <tr><td>12.5</td><td>半精车、精铣、粗镗</td><td>一般端面、非重要配合面。</td></tr>
        <tr><td>6.3 / 3.2</td><td>精车、精铣、铰孔</td><td>普通轴颈、齿轮端面、键槽底面。</td></tr>
        <tr><td>1.6</td><td>精车、精铰、粗磨</td><td>轴承位、一般配合轴颈、定位面。</td></tr>
        <tr><td>0.8 / 0.4</td><td>磨削、精铰、研磨</td><td>重要轴颈、液压件、密封面。</td></tr>
        <tr><td>0.2 及以下</td><td>研磨、珩磨、超精加工</td><td>精密主轴、量规、阀面。</td></tr>
      </tbody>
    </table></div>
    <p>规律：Ra 越小，加工成本越高。满足使用要求即可，不要对所有面都标高精度。</p>`,

  heat: `
    <span class="tag-warn">硬度为常见工艺下的大致范围，随截面尺寸、回火温度和标准变化。</span>
    <h3>常用钢材热处理参考</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>材料</th><th>工艺</th><th>大致硬度/组织</th><th>用途</th></tr></thead>
      <tbody>
        <tr><td>Q235</td><td>一般不热处理</td><td>热轧态</td><td>机架、垫板、焊接结构件。</td></tr>
        <tr><td>45钢</td><td>正火</td><td>约 170～217 HBW</td><td>载荷不大的轴、销，改善切削性。</td></tr>
        <tr><td>45钢</td><td>调质（淬火+高温回火）</td><td>约 220～280 HBW</td><td>传动轴、齿轮坯、连杆，综合力学性能好。</td></tr>
        <tr><td>45钢</td><td>表面淬火+低温回火</td><td>表面约 45～55 HRC</td><td>齿轮齿面、轴颈，要求耐磨且芯部有韧性。</td></tr>
        <tr><td>40Cr</td><td>调质</td><td>约 250～320 HBW</td><td>较大载荷或较大截面的轴、齿轮。</td></tr>
        <tr><td>40Cr</td><td>淬火+中/低温回火</td><td>约 45～55 HRC</td><td>高强螺栓、齿轮、销轴。</td></tr>
        <tr><td>65Mn</td><td>淬火+中温回火</td><td>约 42～50 HRC</td><td>弹簧、弹性垫圈。</td></tr>
      </tbody>
    </table></div>
    <p>设计图上应写清热处理方式、硬度范围和硬化层深度；具体工艺由热处理厂按材料炉批调整。</p>`,

  surface: `
    <h3>常见表面处理对照</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>工艺</th><th>主要作用</th><th>常见基材/备注</th></tr></thead>
      <tbody>
        <tr><td>发黑（发蓝）</td><td>轻微防锈、消光、尺寸变化极小</td><td>碳钢、合金钢；防锈能力弱，常涂油。</td></tr>
        <tr><td>镀锌</td><td>防腐，成本低</td><td>碳钢件、紧固件；有彩锌、蓝白锌等，注意氢脆。</td></tr>
        <tr><td>镀镍</td><td>防腐且较耐磨、外观好</td><td>钢、铜；镀层均匀性一般。</td></tr>
        <tr><td>镀铬</td><td>高硬度、耐磨、装饰</td><td>轴、模具、装饰件；分硬铬与装饰铬。</td></tr>
        <tr><td>阳极氧化</td><td>形成氧化膜，可染色，耐磨耐蚀</td><td>铝及铝合金；硬质阳极氧化更耐磨。</td></tr>
        <tr><td>发黑/钝化</td><td>提高耐蚀性</td><td>不锈钢；不改变尺寸与外观基调。</td></tr>
        <tr><td>喷塑（粉末涂装）</td><td>防腐、装饰、绝缘</td><td>机架、钣金外壳；膜层较厚。</td></tr>
        <tr><td>喷漆</td><td>装饰与防锈</td><td>各类壳体；颜色灵活，硬度低于喷塑。</td></tr>
      </tbody>
    </table></div>`,

  welding: `
    <span class="tag-warn">图形符号请以 GB/T 324、GB/T 12212 为准，这里只解释常见含义。</span>
    <h3>常见焊缝符号</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>符号特征</th><th>含义</th></tr></thead>
      <tbody>
        <tr><td>三角形</td><td>角焊缝；旁边数字为焊脚尺寸 K。</td></tr>
        <tr><td>V 形 / 单边 V 形</td><td>V 形坡口对接焊缝，数字常表示坡口角度、间隙和钝边。</td></tr>
        <tr><td>符号在基准线实线侧</td><td>焊缝在箭头侧；在虚线侧表示另一侧。</td></tr>
        <tr><td>圆圈（拐角处）</td><td>沿工件周围焊接（周圈焊）。</td></tr>
        <tr><td>涂黑小旗</td><td>现场焊缝（安装时焊接）。</td></tr>
        <tr><td>尾部标注</td><td>焊接方法、焊条/焊丝牌号、质量要求等补充说明。</td></tr>
      </tbody>
    </table></div>
    <p>读图时先找基准线、箭头和尾部注释，再看基本符号与尺寸数字；对称焊缝通常省略虚线。</p>`,

  profiles: `
    <span class="tag-warn">仅列少量常用等边角钢理论重量，完整规格查 GB/T 706 或型钢手册。</span>
    <h3>型号表示方法</h3>
    <p>等边角钢 <b>∠50×5</b> 表示两边宽 50 mm、壁厚 5 mm；槽钢如 [10 表示高度 100 mm 的 10 号槽钢；工字钢如 I20a 表示高度 200 mm 的 a 型工字钢。</p>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>规格</th><th>截面面积 (cm²)</th><th>理论重量 (kg/m)</th></tr></thead>
      <tbody>
        <tr><td>∠40×4</td><td>3.086</td><td>2.422</td></tr>
        <tr><td>∠50×5</td><td>4.803</td><td>3.770</td></tr>
        <tr><td>∠63×6</td><td>7.288</td><td>5.721</td></tr>
        <tr><td>∠80×8</td><td>12.303</td><td>9.658</td></tr>
      </tbody>
    </table></div>
    <p>钢板、圆钢、钢管的重量可直接用“重量速算”工具；型钢的惯性矩、回转半径等参数需查完整规格表，后续补入。</p>`,

  oring: `
    <span class="tag-warn">沟槽尺寸与标准、密封形式（动/静密封）和材料相关，切勿凭经验直接开模。</span>
    <h3>选 O 形圈的步骤</h3>
    <ol>
      <li>确定密封形式：径向密封（活塞/活塞杆）还是轴向密封（端面），动密封还是静密封。</li>
      <li>确定工作压力、温度范围和介质（油、水、气体、酸碱）。</li>
      <li>按安装空间确定 O 形圈内径 d₁ 和线径 d₂，优先选标准规格（GB/T 3452.1）。</li>
      <li>按标准确定沟槽宽、深、圆角和配合间隙；动密封还要考虑压缩率、拉伸率和填充率。</li>
      <li>选择材料：NBR 耐油常用，FKM 耐高温耐介质，EPDM 耐水/耐候但不耐矿物油，硅胶耐温宽但耐磨较差。</li>
      <li>高压或间隙较大时加挡圈，防止挤隙咬伤。</li>
    </ol>
    <p>实际沟槽尺寸请查 GB/T 3452.2 或密封件厂家样本（如特瑞堡、NOK），并做耐压与寿命试验。</p>`,

  coupling: `
    <h3>常见联轴器对比</h3>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>类型</th><th>补偿偏差能力</th><th>特点与场合</th></tr></thead>
      <tbody>
        <tr><td>凸缘联轴器（刚性）</td><td>几乎无</td><td>结构简单、扭矩大，要求两轴严格对中，载荷平稳。</td></tr>
        <tr><td>弹性套柱销联轴器</td><td>少量偏移与缓冲</td><td>正反转多、启动频繁的中小功率传动，如电机—泵。</td></tr>
        <tr><td>梅花弹性联轴器</td><td>减振、补偿小偏差</td><td>伺服、步进、数控机床进给，应用广泛。</td></tr>
        <tr><td>膜片联轴器</td><td>补偿角向/轴向偏差，无间隙</td><td>高速、高精度伺服传动，免润滑。</td></tr>
        <tr><td>万向联轴器</td><td>允许较大角偏差</td><td>两轴夹角较大的传动，如车辆、轧机。</td></tr>
        <tr><td>齿式联轴器</td><td>综合偏移能力强、扭矩大</td><td>重型机械，需润滑，成本较高。</td></tr>
      </tbody>
    </table></div>
    <h3>选型要点</h3>
    <ul>
      <li>计算扭矩：T_c = K·T_n，K 为工况系数（冲击、频繁正反转取大值）。</li>
      <li>校核转速不超过联轴器允许最高转速。</li>
      <li>根据安装误差、对中条件选择刚性或弹性类型。</li>
      <li>核对轴孔直径、键槽形式和连接方式；伺服场合关注转动惯量与背隙。</li>
    </ul>`
};
