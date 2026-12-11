import { formaxLogoShapes } from './data/formax-logo-shapes.js';
import { harmonyLogoShapes } from './data/harmony-logo-shapes.js';
import { utcLogoShapes } from './data/utc-logo-shapes.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T={
vi:{back:'← Về trang chủ',role:'Add-in · App Windows · Web',loc:'Hà Nội, Việt Nam',lead:'Lập trình viên C# / C++ với 4 năm kinh nghiệm làm add-in CAD/BIM trên Revit, AutoCAD, Civil 3D và ArchiCAD: chuyển IFC, JSON thành đối tượng native, tự động hoá giàn giáo, mạng chữa cháy và hệ MEP. Hiện làm tại Formax Technologies cho khách hàng Nhật Bản. Ngoài add-in, mình còn làm app Windows, công cụ AI và website (như sniplite và chính trang GiangLab này) để biến việc lặp đi lặp lại thành một nút bấm.',
 exp:'Kinh nghiệm',ee:'Kinh nghiệm & học vấn',proj:'Dự án tiêu biểu',edu:'Học vấn',skills:'Kỹ năng',shint:'Rê chuột hoặc bấm vào một kỹ năng để thấy dự án nào dùng nó.',now:'nay',study:'Học',yrs:'năm',oss:'Mã nguồn mở',
 hint:'Kéo để xoay · bấm cấu kiện',wire:'Wireframe',close:'Đóng',unavailable:'Không thể tải mô hình 3D.',foot:'Bản mockup · thông số trong bảng Properties là số minh hoạ.',
 tb:['Hồ sơ năng lực','Người lập','Tỷ lệ','Phiên bản','Tờ'],
 sc:{desk:['Góc làm việc','Add-in · App Windows · Web','Bàn làm việc'],frame:['Kết cấu khung','Revit · Structural framing','Khung'],scaf:['Giàn giáo','Khung, giằng, sàn thao tác, cầu thang','Giàn giáo'],fire:['Chữa cháy sprinkler','Ống chính → nhánh → đầu phun','PCCC'],ifc:['IFC → Revit Native','Điểm IFC thành cột, dầm, sàn','IFC'],json:['JSON → ArchiCAD','Đối tượng đặt theo toạ độ','JSON'],mep:['Hệ thống MEP','Tuyến ống tự nối','MEP'],snip:['sniplite','Chụp, khoanh vùng, ghim lên màn hình','sniplite'],formax:['Formax Technologies','Lập trình viên add-in Revit · 10/2025 – nay','Formax'],harmony:['Harmony Advanced Technologies','Lập trình viên · 03/2023 – 09/2025','Harmony'],utc:['Đại học Giao thông Vận tải','Kỹ sư Tự động hoá thiết kế cầu đường · 2017–2021','ĐH GTVT']},
 sg:['Ngôn ngữ','Nền tảng CAD/BIM','Giao diện','Phát hành & chất lượng','Công cụ'],
 cards:{x:['Formax Technologies','Lập trình viên add-in Revit',['Phát triển add-in Revit cho khách hàng Nhật Bản, một mã nguồn chạy trên Revit 2024–2027 (C#, WPF/MVVM).','Làm chính hai sản phẩm: thiết kế giàn giáo tự động và mạng chữa cháy sprinkler.','Viết unit test, review code, quản lý issue và merge request trên GitLab.','Sản phẩm: Scaffolding (giàn giáo) và Sprinkler (mạng chữa cháy), xem ở mục Dự án tiêu biểu.']],
  h:['Harmony Advanced Technologies','Lập trình viên',['Add-in Revit, Civil 3D, AutoCAD (C#) và ArchiCAD (C++) cho khách hàng trong và ngoài nước.','PM một số dự án: phân tích yêu cầu, chia việc, bàn giao cho khách.','Launcher, license, installer và mã hoá chống dịch ngược cho sản phẩm thương mại.','Hướng dẫn thực tập sinh, viết tài liệu kỹ thuật.','Dự án tiêu biểu: Tepsco IFC Convert, ArchiCAD reading JSON, Flash BIM Việt Nam, Dirits Solution.']],
  s:['Scaffolding · Giàn giáo trên Revit','Thiết kế và thống kê giàn giáo tự động',['Dựng giàn giáo theo tuyến tường: khung, giằng, sàn thao tác, lan can, cầu thang.','Xuất bảng thống kê vật tư (集計表) theo tầng ra Excel.','Hỗ trợ Revit 2024–2027, hơn 1.000 unit test.']],
  p:['Sprinkler · Mạng chữa cháy (PCCC)','Tự dựng mạng ống sprinkler trong Revit',['Dựng mạng ống chính → ống nhánh → đầu phun theo quy định của khách hàng.','Xử lý riêng cao độ, đường kính, phụ kiện và kết nối cho từng loại ống.']],
  t:['Tepsco IFC Convert','Chuyển IFC sang đối tượng Revit native',['Trích xuất hình học từ IFC, tự tạo cột, dầm, tường, sàn, MEP, lan can đúng kích thước và góc xoay.','Kỹ sư làm trực tiếp trên Revit thay vì dựng lại thủ công; áp dụng trong dự án của Tepsco.']],
  a:['ArchiCAD reading JSON','Add-in C++ cho ArchiCAD',['Import JSON chứa toạ độ, kích thước, vật liệu, level, hướng.','Tự đặt đối tượng đúng vị trí, hình học và thuộc tính.']],
  f:['Flash BIM Việt Nam','Bộ plugin Revit cho MEP',['Launcher kết nối web service, quản lý license online.','Plugin MEP tự động hoá thao tác lặp lại; installer đa phiên bản.']],
  d:['Dirits Solution','Công cụ hỗ trợ BIM trên Revit',['License online/offline, installer đa phiên bản.','Giảm thao tác gán thông số MEP, đồng bộ Family.']],
  n:['sniplite','Công cụ chụp và ghim màn hình cho Windows',['Lõi chụp và vẽ viết bằng assembly, cả chương trình khoảng 400 KB.','Chụp, chú thích, ghim ảnh, nhận dạng chữ (kể cả bảng), chụp cuộn trang; 8 ngôn ngữ.','Mã nguồn mở MIT: github.com/TruongGiangg/sniplite']],
  u:['Đại học Giao thông Vận tải','Kỹ sư Tự động hoá thiết kế cầu đường',['Đồ án: add-in tự tạo đối tượng Revit từ mô hình IFC, giảm 60–70% thao tác thiết kế.']]}},
en:{back:'← Back to home',role:'Add-ins · Windows apps · Web',loc:'Hanoi, Vietnam',lead:'C# / C++ developer with 4 years of experience building CAD/BIM add-ins for Revit, AutoCAD, Civil 3D and ArchiCAD: turning IFC and JSON into native elements and automating scaffolding, sprinkler networks and MEP systems. I currently work at Formax Technologies for Japanese clients. Beyond add-ins I build Windows apps, AI tools and websites (such as sniplite and this GiangLab site) that turn repetitive work into one click.',
 exp:'Experience',ee:'Experience & education',proj:'Selected projects',edu:'Education',skills:'Skills',shint:'Hover or tap a skill to see which projects use it.',now:'now',study:'Study',yrs:'yrs',oss:'Open source',
 hint:'Drag to orbit · click a member',wire:'Wireframe',close:'Close',unavailable:'The 3D model is unavailable.',foot:'Mockup · values in the Properties panel are illustrative.',
 tb:['Résumé','Drawn by','Scale','Revision','Sheet'],
 sc:{desk:['Workspace','Add-ins · Windows apps · Web','Desk'],frame:['Structural frame','Revit · Structural framing','Frame'],scaf:['Scaffolding','Frames, braces, decks, stairs','Scaffold'],fire:['Sprinkler system','Main → branch → heads','Fire'],ifc:['IFC → Revit native','IFC points become columns, beams, slabs','IFC'],json:['JSON → ArchiCAD','Elements placed by coordinates','JSON'],mep:['MEP systems','Pipe runs that connect themselves','MEP'],snip:['sniplite','Capture, select, pin to screen','sniplite'],formax:['Formax Technologies','Revit add-in developer · 10/2025 – now','Formax'],harmony:['Harmony Advanced Technologies','Software developer · 03/2023 – 09/2025','Harmony'],utc:['University of Transport and Communications','Automated Bridge & Road Design · 2017–2021','UTC']},
 sg:['Languages','CAD/BIM platforms','UI','Delivery & quality','Tools'],
 cards:{x:['Formax Technologies','Revit add-in developer',['Revit add-ins for Japanese clients, one codebase for Revit 2024–2027 (C#, WPF/MVVM).','Lead developer on two products: automated scaffolding design and sprinkler networks.','Unit tests, code review, issues and merge requests on GitLab.','Products: Scaffolding and Sprinkler, see Selected projects below.']],
  h:['Harmony Advanced Technologies','Software developer',['Add-ins for Revit, Civil 3D, AutoCAD (C#) and ArchiCAD (C++) for local and overseas clients.','Project manager on several projects: requirements, task split, delivery.','Launchers, licensing, installers and anti-decompilation for commercial products.','Mentoring interns and writing technical documentation.','Selected projects: Tepsco IFC Convert, ArchiCAD reading JSON, Flash BIM Vietnam, Dirits Solution.']],
  s:['Scaffolding for Revit','Automated scaffolding design and take-off',['Builds scaffolding along wall routes: frames, braces, decks, guardrails, stairs.','Exports the quantity table (集計表) per tier to Excel.','Supports Revit 2024–2027, over 1,000 unit tests.']],
  p:['Sprinkler network','Automatic sprinkler piping in Revit',['Lays out main → branch → sprinkler heads following the client\'s rules.','Handles elevation, diameter, fittings and connections separately for each pipe role.']],
  t:['Tepsco IFC Convert','IFC to native Revit elements',['Extracts IFC geometry and creates columns, beams, walls, floors, MEP and railings with exact size and rotation.','Engineers work directly in Revit instead of remodelling by hand; used on Tepsco projects.']],
  a:['ArchiCAD reading JSON','C++ add-on for ArchiCAD',['Imports JSON with coordinates, sizes, materials, levels and orientation.','Places elements at the right position with correct geometry and properties.']],
  f:['Flash BIM Vietnam','Revit plugin suite for MEP',['Launcher with web service connection and online licensing.','MEP plugins automating repetitive work; multi-version installer.']],
  d:['Dirits Solution','BIM tools for Revit',['Online and offline licensing, multi-version installer.','Fewer manual steps for MEP parameters; Family synchronisation.']],
  n:['sniplite','Screenshot and pin tool for Windows',['Capture and drawing core written in assembly; about 400 KB in total.','Capture, annotate, pin, text recognition (tables too), scrolling capture; 8 languages.','MIT open source: github.com/TruongGiangg/sniplite']],
  u:['University of Transport and Communications','Engineer, Automated Bridge & Road Design',['Thesis: add-in that creates Revit elements from IFC models, cutting design work by 60–70%.']]}},
ja:{back:'← ホームへ戻る',role:'アドイン・Windows アプリ・Web',loc:'ベトナム・ハノイ',lead:'Revit・AutoCAD・Civil 3D・ArchiCAD 向け CAD/BIM アドイン開発 4 年の経験を持つ C# / C++ エンジニアです。IFC・JSON からのネイティブ要素生成や、足場・スプリンクラー・設備の自動化を手がけ、現在は Formax Technologies で日本のお客様向けに開発しています。アドインのほか、Windows アプリ、AI ツール、Web サイト（sniplite やこの GiangLab など）も制作し、繰り返し作業をワンクリックにしています。',
 exp:'職歴',ee:'職歴・学歴',proj:'主なプロジェクト',edu:'学歴',skills:'スキル',shint:'スキルにカーソルを合わせると、使用したプロジェクトが強調されます。',now:'現在',study:'学業',yrs:'年',oss:'オープンソース',
 hint:'ドラッグで回転・部材をクリック',wire:'ワイヤーフレーム',close:'閉じる',unavailable:'3D モデルを表示できません。',foot:'モックアップ・プロパティの数値は例示です。',
 tb:['職務経歴書','作成者','縮尺','改訂','図面番号'],
 sc:{desk:['ワークスペース','アドイン・Windows アプリ・Web','デスク'],frame:['構造フレーム','Revit・構造フレーム','フレーム'],scaf:['足場','建枠・ブレース・布板・階段','足場'],fire:['スプリンクラー設備','主管 → 枝管 → ヘッド','消火'],ifc:['IFC → Revit ネイティブ','IFC の点群が柱・梁・床に','IFC'],json:['JSON → ArchiCAD','座標どおりに要素を配置','JSON'],mep:['設備（MEP）','配管ルートが自動で接続','MEP'],snip:['sniplite','キャプチャ・範囲選択・画面に固定','sniplite'],formax:['Formax Technologies','Revit アドイン開発者・2025/10 – 現在','Formax'],harmony:['Harmony Advanced Technologies','ソフトウェア開発者・2023/03 – 2025/09','Harmony'],utc:['交通運輸大学','橋梁・道路設計自動化・2017–2021','UTC']},
 sg:['言語','CAD/BIM プラットフォーム','UI','配布・品質','ツール'],
 cards:{x:['Formax Technologies','Revit アドイン開発者',['日本のお客様向け Revit アドインを開発。1 つのコードで Revit 2024–2027 に対応（C#、WPF/MVVM）。','足場の自動設計とスプリンクラー配管の 2 製品を主担当。','単体テスト、コードレビュー、GitLab での課題・マージリクエスト管理。','製品：Scaffolding（足場）と Sprinkler（スプリンクラー）。「主なプロジェクト」を参照。']],
  h:['Harmony Advanced Technologies','ソフトウェア開発者',['国内外のお客様向けに Revit・Civil 3D・AutoCAD（C#）、ArchiCAD（C++）のアドインを開発。','複数プロジェクトの PM（要件分析・タスク分担・納品）。','商用製品のランチャー、ライセンス、インストーラー、難読化。','インターンの指導と技術資料の作成。','主なプロジェクト：Tepsco IFC Convert、ArchiCAD reading JSON、Flash BIM ベトナム、Dirits Solution。']],
  s:['Scaffolding（Revit 足場）','足場の自動設計と集計',['壁ルートに沿って建枠・ブレース・布板・手すり・階段を自動配置。','段ごとの集計表を Excel に出力。','Revit 2024–2027 対応、単体テスト 1,000 件以上。']],
  p:['スプリンクラー配管','Revit でのスプリンクラー自動配管',['お客様の基準に沿って主管 → 枝管 → ヘッドを自動配置。','配管の役割ごとに高さ・口径・継手・接続を個別に処理。']],
  t:['Tepsco IFC Convert','IFC から Revit ネイティブ要素へ変換',['IFC から形状を抽出し、柱・梁・壁・床・設備・手すりを正確な寸法と回転で自動作成。','手作業で作り直さず Revit 上で直接作業可能に。Tepsco の案件で運用。']],
  a:['ArchiCAD reading JSON','ArchiCAD 用 C++ アドオン',['座標・寸法・材質・レベル・向きを含む JSON を読み込み。','正しい位置・形状・属性で要素を自動配置。']],
  f:['Flash BIM ベトナム','設備向け Revit プラグイン群',['Web サービス連携とオンラインライセンス管理のランチャー。','繰り返し作業を自動化する設備プラグイン、複数バージョン対応インストーラー。']],
  d:['Dirits Solution','Revit 用 BIM 支援ツール',['オンライン／オフラインライセンス、複数バージョン対応インストーラー。','設備パラメータ入力の削減、ファミリの同期。']],
  n:['sniplite','Windows 用スクリーンショット・ピン留めツール',['キャプチャと描画のコアをアセンブリで実装、全体で約 400 KB。','キャプチャ、注釈、ピン留め、文字認識（表にも対応）、スクロールキャプチャ。8 言語対応。','MIT ライセンスのオープンソース：github.com/TruongGiangg/sniplite']],
  u:['交通運輸大学','橋梁・道路設計自動化 エンジニア',['卒業制作：IFC モデルから Revit 要素を自動作成するアドイン。設計作業を 60〜70% 削減。']]}}};
const CARDS=[['exp','x','formax','10/2025',null,['C#','WPF','Revit API','Unit test','GitLab']],
 ['exp','h','harmony','03/2023','09/2025',['C#','C++','WPF','WinForms','Revit API','AutoCAD .NET','Civil 3D','ArchiCAD SDK','Installer','License','Git','SVN']],
 ['proj','s','scaf','10/2025',null,['C#','WPF','Revit API','Excel','Unit test']],
 ['proj','p','fire','10/2025',null,['C#','Revit API','MEP']],
 ['proj','t','ifc','06/2023','07/2025',['C#','WPF','Revit API','IFC','Material Design']],
 ['proj','a','json','05/2024','05/2025',['C++','ArchiCAD SDK','JSON']],
 ['proj','f','mep','02/2024','09/2025',['C#','Revit API','WPF','MEP','Installer','License']],
 ['proj','d','mep','05/2024','09/2025',['C#','Revit API','WPF','MEP','Installer','License']],
 ['proj','n','snip','oss',null,['Assembly','Win32','OCR','Git']],
 ['edu','u','utc','2017','2021',['C#','WPF','Revit API','IFC']]];
const SK=[['C#','C++','Assembly'],['Revit API','AutoCAD .NET','Civil 3D','ArchiCAD SDK','IFC','JSON','MEP'],['WPF','WinForms','Material Design','Win32'],['Installer','License','Unit test','Excel','OCR'],['Git','GitLab','SVN','Visual Studio']];

const SCENE_KEYS = ['desk','frame','scaf','fire','ifc','json','mep','snip','formax','harmony','utc'];
const SNIPLITE_REPO = 'github.com/TruongGiangg/sniplite';

function projectText(text) {
 if (!text.endsWith(SNIPLITE_REPO)) return esc(text);
 return esc(text.slice(0, -SNIPLITE_REPO.length)) +
  `<a href="https://${SNIPLITE_REPO}">${SNIPLITE_REPO}</a>`;
}

export function initCv({ i18n } = {}) {
 const app = document.querySelector('.cv-app');
 const doc = document.getElementById('cv-content');
 const vp = document.getElementById('cv-viewport');
 const props = document.getElementById('cv-properties');
 const steps = document.getElementById('cv-steps');
 const wire = document.getElementById('cv-wire');
 const hint = document.getElementById('cv-hint');
 const fallback = document.getElementById('cv-fallback');
 const title = document.getElementById('cv-scene-title');
 const description = document.getElementById('cv-scene-description');
 const header = document.querySelector('.bar');
 let lang = 'vi', scene = SCENE_KEYS[0], t0 = performance.now();
 let cards = [], activeCard = -1, pinned = null, manualUntil = 0;
 let onSceneChange = () => {}, setWire = () => {}, refreshProperties = () => {};

 function label() {
  const [name, subtitle] = T[lang].sc[scene];
  title.textContent = name;
  description.textContent = subtitle;
  for (const button of steps.children) {
   const active = button.dataset.k === scene;
   button.setAttribute('aria-pressed', active);
   if (!active) continue;
   const { left, right } = button.getBoundingClientRect();
   const bounds = steps.getBoundingClientRect();
   if (left < bounds.left) steps.scrollLeft += left - bounds.left;
   if (right > bounds.right) steps.scrollLeft += right - bounds.right;
  }
 }

 function selectScene(key, cardIndex = -1) {
  if (activeCard !== cardIndex) {
   cards[activeCard]?.classList.remove('cv-current');
   cards[cardIndex]?.classList.add('cv-current');
   activeCard = cardIndex;
  }
  if (key === scene) return;
  scene = key;
  onSceneChange(key);
  label();
 }

 function highlight(skill) {
  for (const card of cards) {
   if (!card.hasAttribute('data-tags')) continue;
   const matches = !!skill && card.dataset.tags.split('|').includes(skill);
   card.classList.toggle('cv-dimmed', !!skill && !matches);
   card.classList.toggle('cv-match', matches);
   for (const tag of card.querySelectorAll('.cv-tags i')) {
    tag.classList.toggle('cv-active', tag.textContent === skill);
   }
  }
  for (const button of doc.querySelectorAll('[data-sk]')) {
   button.setAttribute('aria-pressed', button.dataset.sk === pinned);
  }
 }

 function render() {
  lang = Object.hasOwn(T, i18n?.lang) ? i18n.lang : 'vi';
  const L = T[lang];
 const card=([sec,k,sc,a,b,tags])=>{const [t,s,li]=L.cards[k];const ul=`<ul>${li.map(x=>`<li>${projectText(x)}</li>`).join('')}</ul><div class="cv-tags">${tags.map(x=>`<i>${esc(x)}</i>`).join('')}</div>`;
  if(sec==='proj')return `<article class="cv-card" data-scene="${sc}" data-tags="${esc(tags.join('|'))}"><div class="cv-card-head"><h3>${esc(t)}</h3><span class="cv-date">${a==='oss'?esc(L.oss):esc(a)+' – '+esc(b||L.now)}</span></div><p class="cv-card-sub">${esc(s)}</p>${ul}</article>`;
  return `<article class="cv-card cv-level${b?' cv-past':''}" data-scene="${sc}" data-tags="${esc(tags.join('|'))}"><div class="cv-lh"><b>${esc(a)}</b><i>${esc(b||L.now)}</i></div><div class="cv-lb"><h3>${esc(t)}</h3><p class="cv-card-sub">${esc(s)}</p>${ul}</div></article>`};
 const sec=n=>CARDS.filter(c=>c[0]===n).map(card).join('');
 doc.innerHTML=`<div class="cv-card cv-intro" data-scene="desk"><div class="cv-head"><img class="cv-avatar" src="assets/avatar.webp" alt="" width="96" height="96"><div><h1>Nguyễn Trường Giang</h1>
 <p class="cv-role"><b>C# / C++ Developer</b> · ${esc(L.role)}</p></div></div>
 <div class="cv-contact"><a href="mailto:ntgiangg3007@gmail.com">ntgiangg3007@gmail.com</a><span>${esc(L.loc)}</span></div>
 <p class="cv-lead">${esc(L.lead)}</p></div>
 <h2>${esc(L.ee)}</h2><div>${sec('exp')}${sec('edu')}</div>
 <h2>${esc(L.proj)}</h2><div>${sec('proj')}</div>
 <h2>${esc(L.skills)}</h2>
 <div class="cv-skills">${SK.map((g,i)=>`<section class="cv-skill-group"><h4>${esc(L.sg[i])}</h4><div class="cv-chips">${g.map(k=>{const n=CARDS.filter(c=>c[5].includes(k)).length;return `<button data-sk="${esc(k)}">${esc(k)}</button>`}).join('')}</div></section>`).join('')}</div>
 <div class="cv-title-block"><div class="cv-title-row"><span>Nguyễn Trường Giang · ${esc(L.tb[0])}</span><span>C# / C++ · BIM</span></div>
  <div><small>${esc(L.tb[1])}</small>NTG</div><div><small>${esc(L.tb[2])}</small>1 : 1</div><div><small>${esc(L.tb[3])}</small>2026.12</div><div><small>${esc(L.tb[4])}</small>CV-001</div></div>`;

  cards = [...doc.querySelectorAll('.cv-card[data-scene]')];
  cards[activeCard]?.classList.add('cv-current');
  steps.innerHTML = SCENE_KEYS.map(key =>
   `<button type="button" class="cv-button" data-k="${key}">${esc(L.sc[key][2])}</button>`
  ).join('');
  hint.textContent = L.hint;
  wire.textContent = L.wire;
  fallback.textContent = L.unavailable;
  label();
  highlight(pinned);
  refreshProperties();
 }

 doc.addEventListener('pointerover', event => {
  const chip = event.target.closest('[data-sk]');
  if (chip && !pinned) highlight(chip.dataset.sk);
 });
 doc.addEventListener('pointerout', event => {
  const chip = event.target.closest('[data-sk]');
  if (chip && !chip.contains(event.relatedTarget) && !pinned) highlight(null);
 });
 doc.addEventListener('click', event => {
  const chip = event.target.closest('[data-sk]');
  if (chip) {
   pinned = pinned === chip.dataset.sk ? null : chip.dataset.sk;
   highlight(pinned);
   return;
  }
  const card = event.target.closest('.cv-card');
  if (card && !event.target.closest('a')) {
   manualUntil = performance.now() + 900;
   selectScene(card.dataset.scene, cards.indexOf(card));
  }
 });
 steps.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  manualUntil = performance.now() + 900;
  selectScene(button.dataset.k);
 });
 wire.addEventListener('click', () => {
  const enabled = app.classList.toggle('cv-wire');
  wire.setAttribute('aria-pressed', enabled);
  setWire(enabled);
 });

 function updateSceneFromScroll() {
  if (performance.now() < manualUntil) return;
  if (scrollY < 80) {
   selectScene(cards[0].dataset.scene, 0);
   return;
  }
  const headerBottom = header.getBoundingClientRect().bottom;
  const stacked = matchMedia('(width < 900px)').matches;
  const viewportBottom = stacked ? vp.getBoundingClientRect().bottom : headerBottom;
  const visibleTop = Math.max(headerBottom, viewportBottom);
  const focusY = visibleTop + (innerHeight - visibleTop) * .45;
  let nearest = -1, distance = Infinity;
  for (const [index, card] of cards.entries()) {
   const { top, bottom } = card.getBoundingClientRect();
   const delta = Math.max(top - focusY, focusY - bottom, 0);
   if (delta >= distance) continue;
   nearest = index;
   distance = delta;
  }
  if (nearest >= 0) selectScene(cards[nearest].dataset.scene, nearest);
 }

 let scrollFrame = 0;
 const queueSceneUpdate = () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
   scrollFrame = 0;
   updateSceneFromScroll();
  });
 };
 render();
 i18n?.onChange(render);
 addEventListener('scroll', queueSceneUpdate, { passive:true });
 addEventListener('resize', queueSceneUpdate);
 addEventListener('pageshow', queueSceneUpdate);
 queueSceneUpdate();

 return {
  mount(THREE) {
   if (!THREE || !mountScene(THREE)) {
    fallback.hidden = false;
    return;
   }
   wire.disabled = false;
   hint.hidden = false;
   vp.classList.add('cv-interactive');
  }
 };

 function mountScene(THREE) {
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let R;
 try {
  R = new THREE.WebGLRenderer({antialias:true, alpha:true});
 } catch {
  return false;
 }
 R.domElement.setAttribute('aria-hidden', 'true');
 R.setPixelRatio(Math.min(devicePixelRatio,2));
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
 vp.prepend(R.domElement);
 const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(32,1,.1,300);
 const sky=new THREE.HemisphereLight(0xffffff,0xb8b2a8,.75);S.add(sky);
 const sun=new THREE.DirectionalLight(0xfff4e6,1.5);sun.position.set(14,24,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:70});sun.shadow.bias=-.0005;S.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.18}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
 const grid=new THREE.GridHelper(40,40,0x8a8a8a,0x8a8a8a);grid.material.transparent=true;grid.material.opacity=.14;S.add(grid);
 const M=(c,r=.75,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const concrete=M(0xd3cec6),slab=M(0xe9e6e0,.9),steel=M(0x4a5566,.45,.4),glass=new THREE.MeshStandardMaterial({color:0x9fb8c8,roughness:.1,transparent:true,opacity:.45}),me=M(0xf25a1d,.5),pipe=M(0x2f7fbf,.35,.3),duct=M(0xb7bec7,.5,.5),sel=new THREE.MeshStandardMaterial({color:0xf25a1d,emissive:0x5a1800,roughness:.5});
 const mats=[concrete,slab,steel,glass,me,pipe,duct,sel];setWire=on=>mats.forEach(m=>{m.wireframe=on;m.needsUpdate=true});ground.visible=true;
 const groups={};SCENE_KEYS.forEach(k=>{groups[k]=new THREE.Group();S.add(groups[k])});
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const add=(k,geo,mat,pos,o={})=>{const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;const g=new THREE.Group();g.add(m);g.position.copy(pos);if(o.q)g.quaternion.copy(o.q);
  m.userData={p:o.p,base:mat};g.userData={l:o.l||0,from:o.from,kind:o.kind,m};groups[k].add(g);return g};
 const frame=k=>{const NX=4,NZ=3,NY=4,SP=3.2,H=3,ox=(NX-1)*SP/2,oz=(NZ-1)*SP/2;
  for(let y=0;y<NY;y++){
   for(let x=0;x<NX;x++)for(let z=0;z<NZ;z++){const mine=y==NY-1&&x==NX-1&&z==0;const g=new THREE.BoxGeometry(.4,H,.4);g.translate(0,H/2,0);
    add(k,g,mine?me:concrete,V(x*SP-ox,y*H,z*SP-oz),{l:y,kind:'col',p:mine?{Family:'Nguyễn Trường Giang',Type:'C# / C++ Developer',Company:'Formax Technologies',Since:'10/2025',Location:'Hà Nội'}:{Family:'Concrete Column',Type:'400 × 400',Level:'L'+(y+1),Height:H*1000+' mm'}})}
   for(let x=0;x<NX-1;x++)for(let z=0;z<NZ;z++)add(k,new THREE.BoxGeometry(SP,.45,.3),concrete,V(x*SP-ox+SP/2,(y+1)*H-.22,z*SP-oz),{l:y+.35,kind:'beam',p:{Family:'Concrete Beam',Type:'300 × 450',Level:'L'+(y+1),Span:SP*1000+' mm'}});
   for(let x=0;x<NX;x++)for(let z=0;z<NZ-1;z++)add(k,new THREE.BoxGeometry(.3,.45,SP),concrete,V(x*SP-ox,(y+1)*H-.22,z*SP-oz+SP/2),{l:y+.35,kind:'beam',p:{Family:'Concrete Beam',Type:'300 × 450',Level:'L'+(y+1),Span:SP*1000+' mm'}});
   add(k,new THREE.BoxGeometry((NX-1)*SP+.6,.18,(NZ-1)*SP+.6),slab,V(0,(y+1)*H+.09,0),{l:y+.6,kind:'slab',p:{Family:'Floor',Type:'Slab 180',Level:'L'+(y+1)}});
   if(y<NY-1)add(k,new THREE.BoxGeometry((NX-1)*SP,H-.6,.06),glass,V(0,y*H+H/2,oz+.25),{l:y+.8,kind:'slab'})}};
 frame('frame');frame('ifc');
 // IFC: a point cloud per member that resolves into the solid
 groups.ifc.children.forEach(g=>{const geo=g.userData.m.geometry,pts=[];geo.computeBoundingBox();const b=geo.boundingBox;for(let i=0;i<40;i++)pts.push(b.min.x+Math.random()*(b.max.x-b.min.x),b.min.y+Math.random()*(b.max.y-b.min.y),b.min.z+Math.random()*(b.max.z-b.min.z));
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const p=new THREE.Points(pg,new THREE.PointsMaterial({color:0xf25a1d,size:.09,transparent:true}));g.add(p);g.userData.pts=p});
 // JSON: a small house whose parts fly to their coordinates
 let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647;const far=()=>V((rnd()-.5)*30,10+rnd()*10,(rnd()-.5)*30);
 const W=9,D=6.5,Hh=3;
 [0,1].forEach(y=>{add('json',new THREE.BoxGeometry(W+.4,.25,D+.4),slab,V(0,y*Hh+.12,0),{l:y*1.4,from:far(),p:{Element:'Slab',Story:y+1,'z':y*Hh*1000+' mm',Source:'model.json'}});
  [[0,-D/2,W,.25],[0,D/2,W,.25],[-W/2,0,.25,D],[W/2,0,.25,D]].forEach(([x,z,w,d],i)=>add('json',new THREE.BoxGeometry(w,Hh-.25,d),y==1&&i==0?me:concrete,V(x,y*Hh+Hh/2+.12,z),{l:y*1.4+.25+i*.18,from:far(),p:y==1&&i==0?{Element:'Wall',Author:'Nguyễn Trường Giang',Tool:'ArchiCAD Add-on (C++)',Source:'model.json'}:{Element:'Wall',Story:y+1,'x':Math.round(x*1000)+' mm',Source:'model.json'}}))});
 const roof=new THREE.ConeGeometry(6.6,2.4,4);roof.rotateY(Math.PI/4);roof.scale(1,1,.75);add('json',roof,steel,V(0,2*Hh+1.35,0),{l:3.2,from:far(),p:{Element:'Roof',Story:'Roof',Source:'model.json'}});
 // MEP: pipe run + duct, segments grow along the route
 const run=(pts,r,mat,base,sys)=>pts.slice(1).forEach((b,i)=>{const a=pts[i],len=a.distanceTo(b),g=new THREE.CylinderGeometry(r,r,len,20);g.translate(0,len/2,0);
  add('mep',g,mat,a,{q:new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()),l:base+i*.55,kind:'grow',p:{System:sys,Size:r>.3?'DN100':'DN50',Length:Math.round(len*1000)+' mm',Segment:'#'+(i+1)}});
  if(i)add('mep',new THREE.SphereGeometry(r*1.25,20,14),mat,a,{l:base+i*.55-.08,kind:'pop',p:{Family:'Elbow 90°',System:sys}})});
 run([V(-8,.6,-4),V(-1,.6,-4),V(-1,.6,3),V(-1,5,3),V(6,5,3),V(6,5,-3)],.32,pipe,0,'Cold Water');
 run([V(-8,1.6,-2),V(2,1.6,-2),V(2,1.6,4),V(2,7,4)],.2,me,.5,'Hot Water');
 const dg=new THREE.BoxGeometry(14,1,1.4);add('mep',dg,duct,V(0,7.6,-1),{l:2.6,kind:'grow',p:{System:'Supply Air',Size:'1400 × 1000'}});
 [-5,0,5].forEach((x,i)=>{add('mep',new THREE.BoxGeometry(.9,.25,.9),steel,V(x,7,-1),{l:3+i*.2,kind:'pop',p:{Family:'Air Terminal',Flow:'250 L/s'}})});

 const ease=k=>1-(1-k)**3,cl=v=>Math.max(0,Math.min(1,v));
 // ---- Scaffolding: frames, braces, decks and a stair along a building wall
 const scafGreen=M(0x3f7d5a,.5,.3),plank=M(0xb8bcc2,.55,.5),wall=M(0xddd8cf,.9);
 mats.push(scafGreen,plank,wall);
 add('scaf',new THREE.BoxGeometry(16,9,4),wall,V(0,4.5,-3.2),{l:0,kind:'pop'});
 const BX=6,BY=4,BW=1.829*1.4,LH=1.7*1.3,FW=1.219*1.1,x0=-BX*BW/2;
 for(let y=0;y<BY;y++){
  for(let b=0;b<=BX;b++){const x=x0+b*BW;[0,FW].forEach(z=>{const g=new THREE.CylinderGeometry(.06,.06,LH,10);g.translate(0,LH/2,0);add('scaf',g,scafGreen,V(x,y*LH,z),{l:y*.9+b*.05,kind:'col',p:{Family:'N28_KhungDung',Type:'A4055B_W1219_H1700',品名:'鳥居型建枠 W1219×H1700',段:(y+1)+'段目'}})});
   add('scaf',new THREE.BoxGeometry(.07,.07,FW),scafGreen,V(x,(y+1)*LH-.15,FW/2),{l:y*.9+.2,kind:'pop'})}
  for(let b=0;b<BX;b++){const x=x0+b*BW+BW/2,len=Math.hypot(BW,LH);
   [1,-1].forEach(sg=>{const br=add('scaf',new THREE.BoxGeometry(len,.05,.05),y==BY-1&&b==0?me:steel,V(x,y*LH+LH/2,FW+.08),{l:y*.9+.35,kind:'pop',p:y==BY-1&&b==0?{Family:'N28_GiangCheo',Author:'Nguyễn Trường Giang',Product:'Scaffolding for Revit',Since:'10/2025'}:{Family:'N28_GiangCheo',Type:'A14_1829_1219',品名:'交叉筋違 1829×1219',段:(y+1)+'段目'}});br.rotation.z=sg*Math.atan2(LH,BW)});
   if(!(b==BX-1&&y<BY-1))add('scaf',new THREE.BoxGeometry(BW-.06,.06,FW-.1),plank,V(x,(y+1)*LH,FW/2),{l:y*.9+.5,kind:'pop',p:{Family:'N28_VanSan',Type:'N6_500_1829',品名:'鋼製布板 500×1829',段:(y+1)+'段目'}})}
  // stair flight inside the last bay
  const sx=x0+(BX-1)*BW+BW/2,st=new THREE.BoxGeometry(Math.hypot(BW*.8,LH),.08,FW*.7);const s1=add('scaf',st,me,V(sx,y*LH+LH/2,FW/2),{l:y*.9+.6,kind:'pop',p:{Family:'N28_CauThang',品名:'アルミ階段枠',段:(y+1)+'段目'}});s1.rotation.z=(y%2?-1:1)*Math.atan2(LH,BW*.8)}
 // ---- Fire: sprinkler network under a ceiling, water after it is built
 const red=M(0xc62b22,.45,.35),brass=M(0xc9a24a,.35,.7),water=new THREE.MeshStandardMaterial({color:0x5aa9e6,transparent:true,opacity:.75,roughness:.1});
 mats.push(red,brass,water);
 add('fire',new THREE.BoxGeometry(18,.25,12),glass,V(0,6.4,0),{l:0,kind:'pop'});
 const pipeRun=(a,b,r,l,p)=>{const len=a.distanceTo(b),g=new THREE.CylinderGeometry(r,r,len,16);g.translate(0,len/2,0);return add('fire',g,red,a,{q:new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()),l,kind:'grow',p})};
 pipeRun(V(-9,0,-5),V(-9,5.8,-5),.28,.2,{Role:'Riser 立管',Size:'DN100'});
 pipeRun(V(-9,5.8,-5),V(8,5.8,-5),.26,.5,{Role:'Main 主管',Size:'DN100',Elevation:'CH −600'});
 const heads=[];
 [-6,-2,2,6].forEach((x,i)=>{pipeRun(V(x,5.8,-5),V(x,5.8,4.5),.14,1+i*.25,{Role:'Branch 枝管',Size:'DN32'});
  [-3,0,3].forEach((z,j)=>{const h=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,.35,10),brass),d=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.04,16),brass);d.position.y=-.2;h.add(c,d);
   const g=add('fire',new THREE.CylinderGeometry(.05,.05,.3,8),red,V(x,5.55,z),{l:1.6+i*.25+j*.1,kind:'pop',p:{Role:'Sprinkler head',Type:'K80 · 72°C',Coverage:'≤ 10 m²',Spacing:'3.0 × 4.0 m'}});h.position.y=-.3;g.add(h);heads.push(g)})});
 const drops=[];for(let i=0;i<180;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.05,6,4),water);d.userData={kind:'sel',h:heads[i%heads.length],o:Math.random(),a:Math.random()*Math.PI*2,r:Math.random()*1.6};d.visible=false;groups.fire.add(d);drops.push(d)}
 // ---- sniplite: a monitor, a selection being drawn, pinned shots floating out
 const dark=M(0x22262c,.4,.2),screen=new THREE.MeshStandardMaterial({color:0xf3f4f6,roughness:.4,emissive:0x202020}),blue=M(0x1677e5,.5),win=M(0xffffff,.6);
 mats.push(dark,screen,blue,win);
 add('snip',new THREE.BoxGeometry(12,7.2,.4),dark,V(0,4.6,0),{l:0,kind:'pop',p:{Tool:'sniplite',Core:'x64 assembly',Size:'≈ 400 KB',License:'MIT'}});
 add('snip',new THREE.BoxGeometry(11.3,6.5,.05),screen,V(0,4.6,.22),{l:.1,kind:'pop'});
 add('snip',new THREE.BoxGeometry(1.2,1.4,.6),dark,V(0,.7,0),{l:0,kind:'pop'});add('snip',new THREE.BoxGeometry(4,.15,2),dark,V(0,.07,0),{l:0,kind:'pop'});
 [[-3,5.6,4,2.6,blue],[1.8,3.6,5,3,win],[-2.6,2.9,3.2,1.6,win]].forEach(([x,y,w,h,m],i)=>add('snip',new THREE.BoxGeometry(w,h,.04),m,V(x,y,.27),{l:.3+i*.15,kind:'pop'}));
 const selG=new THREE.Group();selG.position.set(-.6,4.3,.32);groups.snip.add(selG);selG.userData={l:1.2,kind:'sel',m:null};
 [[0,1.3,4.6,.06],[0,-1.3,4.6,.06],[-2.3,0,.06,2.6],[2.3,0,.06,2.6]].forEach(([x,y,w,h])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.04),me);b.position.set(x,y,0);selG.add(b)});
 [[-4.5,6.5,3.4,2.1,2.2],[5.2,7.2,2.8,1.8,2.7],[4.2,2,3,2,3.1]].forEach(([x,y,w,h,l],i)=>{const g=add('snip',new THREE.BoxGeometry(w,h,.08),i==0?me:win,V(x,y,2.6+i*.6),{l,kind:'fly',from:V(-.6,4.3,.4),p:{Pin:'#'+(i+1),Shortcut:i==0?'F3':'Ctrl+T',Zoom:'mouse wheel'}});g.userData.bob=i})
 // ---- Logos of Formax, Harmony AT and the university: every colour patch is its own extruded solid
 const logoRadius={};
 const buildLogoScene=(key,shapes,width,properties)=>{
  const ys=shapes.flatMap(({outer})=>outer.map(([,y])=>y)),xs=shapes.flatMap(({outer})=>outer.map(([x])=>x));
  // A sphere around the sign keeps it framed at any orbit angle.
  logoRadius[key]=Math.hypot(Math.max(...xs.map((x,i)=>Math.hypot(x,ys[i])))*width,.3);
  buildLogo(key,shapes,width,properties);
 };
 const buildLogo=(key,shapes,width,properties)=>{
  const materials=new Map();
  shapes.forEach(({color,outer,holes},index)=>{
   if(!materials.has(color)){
    const pigment=new THREE.Color(color).convertSRGBToLinear();
    const material=new THREE.MeshStandardMaterial({
     color:pigment,roughness:.68,emissive:pigment,emissiveIntensity:.28
    });
    materials.set(color,material);
    mats.push(material);
   }

   const xs=outer.map(([x])=>x),ys=outer.map(([,y])=>y);
   const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
   const cx=(left+right)/2,cy=(bottom+top)/2;
   const size=Math.min(right-left,top-bottom)*width;
   const depth=Math.min(.5,Math.max(.09,size*.55));
   const bevel=Math.min(.012,size*.18);
   const drawRing=(path,ring)=>{
    const [[x,y],...points]=ring;
    path.moveTo((x-cx)*width,(y-cy)*width);
    points.forEach(([px,py])=>path.lineTo((px-cx)*width,(py-cy)*width));
    path.closePath();
    return path;
   };
   const shape=drawRing(new THREE.Shape(),outer);
   shape.holes=holes.map(hole=>drawRing(new THREE.Path(),hole));
   const geometry=new THREE.ExtrudeGeometry(shape,{
    depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2
   });
   const part=add(key,geometry,materials.get(color),
    V(cx*width,5+cy*width,-depth/2),
    {l:index*.055,kind:'pop',p:properties});
   // The floating sign has no mounting surface to receive a shadow.
   part.userData.m.castShadow=false;
   part.userData.m.receiveShadow=false;
  });
 };

 buildLogoScene('formax',formaxLogoShapes,13,{Company:'Formax Technologies',Role:'Lập trình viên add-in Revit',Period:'10/2025 – nay',Products:'Scaffolding · Sprinkler'});
 buildLogoScene('harmony',harmonyLogoShapes,13,{Company:'Harmony Advanced Technologies',Role:'Lập trình viên',Period:'03/2023 – 09/2025',Work:'Add-in Revit · Civil 3D · AutoCAD · ArchiCAD'});
 buildLogoScene('utc',utcLogoShapes,7.4,{School:'Đại học Giao thông Vận tải',Major:'Tự động hoá thiết kế cầu đường',Period:'2017 – 2021',Thesis:'IFC → Revit add-in'});
 groups.utc.position.y=-1.2;
 ['formax','harmony','utc'].forEach(k=>{groups[k].userData.tick=t=>{groups[k].rotation.y=Math.sin(t*.7)*.3}});
 groups.fire.userData.tick=t=>{const on=t>3.6;for(const d of drops){d.visible=on;if(!on)continue;const u=d.userData,k=(t*.7+u.o)%1,h=u.h.position;d.position.set(h.x+Math.cos(u.a)*u.r*k,5.1-k*5,h.z+Math.sin(u.a)*u.r*k)}};
 groups.snip.userData.tick=t=>{const k=ease(cl((t-1.2)/.8));selG.scale.set(k||.001,k||.001,1);selG.visible=k>0};

 // ---- Desk: a CAD and coding workspace, seen from behind the chair.
 const buildDesk=()=>{
  const paper=M(0xf1eee7), metal=M(0xa6b4c2,.55,.25), ink=M(0x17202b);
  const jacket=M(0x27394c), hair=M(0x15171a), skin=M(0xc68d6b), cobalt=M(0x1f4e9c), orange=M(0xe8590c);
  const display=new THREE.MeshBasicMaterial({color:0x18283b});
  const displayBar=new THREE.MeshBasicMaterial({color:0x3d5670});
  const chalk=new THREE.MeshBasicMaterial({color:0xadc4d7});
  const cyan=new THREE.MeshBasicMaterial({color:0x61baff});
  const amber=new THREE.MeshBasicMaterial({color:0xffa461});
  mats.push(paper,metal,ink,jacket,hair,skin,cobalt,orange,display,displayBar,chalk,cyan,amber);

  // A straight bevel on the major blocks catches the light along their edges.
  const block=(w,h,d,b)=>{
   if (!b) return new THREE.BoxGeometry(w,h,d);
   const x=w/2-b,y=h/2-b,shape=new THREE.Shape();
   shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();
   return new THREE.ExtrudeGeometry(shape,{
    depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1
   }).translate(0,0,b-d/2);
  };
  const part=(geometry,material,x,y,z,l,{p,shadow=false}={})=>{
   const group=add('desk',geometry,material,V(x,y,z),{l,kind:'pop',p});
   group.userData.m.castShadow=shadow;
   group.userData.m.receiveShadow=shadow;
   return group;
  };
  const box=(material,w,h,d,x,y,z,l,{bevel=0,...options}={})=>
   part(block(w,h,d,bevel),material,x,y,z,l,options);
  const cylinder=(material,top,bottom,h,x,y,z,l,options)=>
   part(new THREE.CylinderGeometry(top,bottom,h,12),material,x,y,z,l,options);
  const link=(material,start,end,w,d,l,options)=>{
   const a=V(...start),b=V(...end),mid=a.clone().lerp(b,.5);
   const group=box(material,w,a.distanceTo(b)+w*.28,d,mid.x,mid.y,mid.z,l,options);
   group.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());
   return group;
  };
  const detail=(group,geometry,material,x,y,z)=>{
   const mesh=new THREE.Mesh(geometry,material);
   mesh.position.set(x,y,z);
   group.add(mesh);
   return mesh;
  };

  const surface=4.32;
  const deskInfo={'Hạng mục':'Bàn làm việc','Bề mặt':'Gỗ sơn mờ'};
  box(paper,10.4,.32,4.25,0,surface-.16,-.32,0,{bevel:.08,p:deskInfo,shadow:true});
  for (const x of [-4.65,4.65]) {
   for (const z of [-2.05,1.35]) {
    box(paper,.36,4.16,.36,x,2.08,z,.16,{bevel:.04,shadow:true});
   }
   box(metal,.25,.24,3.55,x,3.78,-.35,.2);
  }

  let cursor;
  for (const side of [-1,1]) {
   const x=side*1.56-.12,z=-1.32;
   const isBim=side<0;
   const p=isBim?{'Màn hình':'Bản vẽ BIM','Công cụ':'Revit API'}:
    {'Màn hình':'Trình soạn thảo','Công cụ':'C# · WPF · MVVM'};
   box(metal,1.42,.13,.78,x,surface+.065,z,.65,{bevel:.03,p});
   box(ink,.24,.81,.28,x,4.78,z,.74,{bevel:.035,p});
   const monitor=box(ink,2.98,1.99,.22,x,6.05,z,1,{bevel:.05,p,shadow:true});
   monitor.rotation.y=-side*.16;
   const pixel=(w,h,px,py,material)=>detail(monitor,new THREE.PlaneGeometry(w,h),material,px,py,.129);
   detail(monitor,new THREE.PlaneGeometry(2.76,1.75),display,0,.035,.115);
   detail(monitor,new THREE.PlaneGeometry(2.76,.2),displayBar,0,.81,.122);
   for (let i=0;i<3;i++) pixel(.075,.06,-1.22+i*.145,.81,i===0?amber:chalk);
   if (isBim) {
    detail(monitor,new THREE.PlaneGeometry(.4,1.5),displayBar,-1.18,-.045,.122);
    for (let i=0;i<5;i++) pixel(.22,.034,-1.18,.52-i*.17,chalk);
    // Floor plan walls, internal partitions and a dimension string.
    for (const [w,h,px,py,material] of [
     [1.74,.045,.13,.49,cyan],[1.74,.045,.13,-.48,cyan],
     [.045,1,-.72,0,cyan],[.045,1,.98,0,cyan],
     [.045,.67,-.12,.17,cyan],[1.1,.045,.43,.11,cyan],
     [.045,.44,.46,-.3,cyan],[.43,.035,-.49,-.17,cyan],
     [1.74,.018,.13,-.67,chalk],[.018,.14,-.72,-.67,chalk],[.018,.14,.98,-.67,chalk]
    ]) pixel(w,h,px,py,material);
   } else {
    for (const [row,indent,length,material] of [
     [0,0,1.45,cyan],[1,1,1.7,chalk],[2,2,.68,amber],[2,7,.72,chalk],
     [3,2,1.32,cyan],[4,2,1.05,chalk],[5,1,.62,amber],[6,0,.26,chalk]
    ]) pixel(length,.044,-1.14+indent*.15+length/2,.53-row*.176,material);
    cursor=pixel(.035,.12,-.79,.53-6*.176,chalk);
   }
  }

  const keyboardInfo={'Thiết bị':'Bàn phím','Thao tác':'Soạn code · phím tắt'};
  const keyboard=box(ink,2.42,.13,.88,-.59,4.385,.98,1.36,{bevel:.035,p:keyboardInfo});
  const key=new THREE.BoxGeometry(.26,.043,.135);
  for (let row=0;row<2;row++) {
   for (let col=0;col<6;col++) detail(keyboard,key,row===0&&col===0?orange:paper,(col-2.5)*.35,.082,(row-1)*.21);
  }
  detail(keyboard,new THREE.BoxGeometry(1.19,.043,.13),paper,0,.082,.301);
  box(cobalt,1.16,.034,1.18,1.37,4.337,.97,1.36,{bevel:.012});
  part(new THREE.SphereGeometry(.5,12,8).scale(.52,.23,.78),paper,1.4,4.437,.96,1.43);

  const mugInfo={'Đồ uống':'Cà phê'};
  const mug=part(new THREE.LatheGeometry([
   [.01,0],[.27,0],[.31,.04],[.35,.53],[.35,.59],[.29,.59],[.285,.53],[.25,.07],[.01,.07]
  ].map(([x,y])=>new THREE.Vector2(x,y)),16),orange,2.7,surface,.48,1.56,{p:mugInfo});
  detail(mug,new THREE.CylinderGeometry(.29,.29,.018,16),ink,0,.455,0);
  detail(mug,new THREE.TorusGeometry(.185,.047,6,12),orange,.35,.31,0);

  const booksInfo={'Hạng mục':'Tài liệu','Chủ đề':'Revit API docs · C# · WPF'};
  [cobalt,orange,jacket].forEach((material,i)=>{
   const w=1.48-i*.11,d=1.03-i*.07;
   const book=box(paper,w,.2,d,-3.73,surface+.125+i*.25,.48,1.4+i*.08,{p:booksInfo});
   book.rotation.y=.13-i*.16;
   const cover=new THREE.BoxGeometry(w+.07,.045,d+.07);
   detail(book,cover,material,0,.103,0);
   detail(book,cover,material,0,-.103,0);
   detail(book,new THREE.BoxGeometry(.055,.204,d+.05),material,-w/2,0,0);
  });
  [-.18,.16].forEach((angle,i)=>{
   box(paper,1.02,.023,.7,3.81+i*.18,4.334+i*.025,1.05-i*.21,1.48+i*.09).rotation.y=angle;
  });
  cylinder(cobalt,.48,.54,.12,4.04,4.38,-1.47,1.25);
  link(metal,[4.04,4.42,-1.47],[4.12,5.72,-1.47],.11,.11,1.28);
  link(metal,[4.12,5.72,-1.47],[3.57,6.23,-1.33],.11,.11,1.31);
  const lampshade=cylinder(cobalt,.17,.45,.34,3.53,6.04,-1.32,1.38);
  lampshade.rotation.z=-.23;
  detail(lampshade,new THREE.CylinderGeometry(.38,.38,.026,12),paper,0,-.167,0);

  const chairX=-.64,chairZ=3.12;
  cylinder(ink,.16,.23,2.04,chairX,1.23,chairZ,1.91);
  for (let i=0;i<5;i++) {
   const a=i*Math.PI*2/5,dx=Math.cos(a),dz=Math.sin(a);
   const foot=box(ink,1.16,.14,.18,chairX+dx*.58,.25,chairZ+dz*.58,1.8,{bevel:.03});
   foot.rotation.y=-a;
   const wheel=cylinder(ink,.15,.15,.15,chairX+dx*1.09,.15,chairZ+dz*1.09,1.8);
   wheel.rotation.set(Math.PI/2,-a,0,'YXZ');
  }
  box(cobalt,2.06,.38,1.75,chairX,2.34,chairZ,2.04,{bevel:.1,shadow:true});
  box(ink,.23,1.73,.24,chairX,3.05,4.02,2.08,{bevel:.04});
  box(cobalt,1.88,1.66,.33,chairX,3.68,4.02,2.18,{bevel:.13,shadow:true}).rotation.x=.1;

  const developer={'Vai trò':'Lập trình viên','Công cụ':'C# · WPF · Revit API'};
  const body={p:developer,bevel:.11,shadow:true};
  const limb={p:developer,bevel:.076};
  // Proportions follow a seated adult: torso and head about 1.3x the first draft, thighs reach under the desk.
  const torso=box(jacket,1.8,2.45,1.1,chairX,3.86,3.02,2.66,body);
  torso.rotation.x=.12;
  box(jacket,1.3,.62,.7,chairX,5.0,3.45,2.69,limb).rotation.x=.16;
  cylinder(skin,.31,.34,.5,chairX,5.5,3.0,2.74,{p:developer});
  const head=box(skin,1.28,1.45,1.18,chairX,6.3,2.98,2.81,body);
  detail(head,block(1.34,.56,1.24,.11),hair,0,.47,.03);
  detail(head,block(1.34,.56,.35,.095),hair,0,.08,.5);
  const hands=[];
  for (const side of [-1,1]) {
   const hip=chairX+side*.5;
   link(ink,[hip,2.8,3.15],[hip,2.95,1.0],.8,.82,2.45,limb);
   link(ink,[hip,2.95,1.0],[hip,.5,1.25],.66,.68,2.45,limb);
   box(hair,.72,.4,1.2,hip,.2,1.0,2.45,limb);
   const shoulder=[chairX+side*.9,4.75,3.0];
   const elbow=[chairX+side*1.05,3.5,2.9];
   const wrist=[chairX+side*.63,4.56,1.35];
   link(jacket,shoulder,elbow,.52,.52,2.75,limb);
   link(jacket,elbow,wrist,.44,.45,2.79,limb);
   hands.push(box(skin,.4,.2,.5,wrist[0],wrist[1],1.22,2.85,{bevel:.05,p:developer}));
  }
  groups.desk.userData.tick=t=>{
   cursor.visible=reduce||t%1.1<.62;
   if (reduce) return;
   head.rotation.y=Math.sin(t*1.13)*.075;
   head.rotation.z=Math.sin(t*.88)*.035;
   hands.forEach((hand,i)=>{hand.position.y=4.56+.045*Math.pow(Math.sin(t*6.6+i*1.4),2)});
  };
 };
 buildDesk();

 const views={desk:[V(14,13.9,19.4),V(0,2.92,.6)],frame:[V(18,13,20),V(0,5,0)],ifc:[V(-17,11,19),V(0,5,0)],json:[V(14,9,15),V(0,3,0)],mep:[V(16,13,17),V(0,3.5,0)],scaf:[V(-14,10,24),V(0,4,0)],fire:[V(14,3,16),V(0,4.2,0)],snip:[V(6,5.5,17),V(0,4,0)],formax:[V(0,6.6,17),V(0,5,0)],harmony:[V(0,6,20),V(0,5,0)],utc:[V(0,6,19),V(0,3.8,0)]};
 let camPos=views[scene][0].clone(),camTgt=views[scene][1].clone(),yaw=0,pitch=0,drag=null,moved=0,pick=null;
 let previousScene;
 const clear=()=>{if(pick){pick.material=pick.userData.base;pick=null}props.hidden=true};
 onSceneChange=k=>{t0=performance.now();yaw=pitch=0;clear();for(const g in groups)groups[g].visible=g===k};
 for(const g in groups)groups[g].visible=g===scene;
 vp.addEventListener('pointerdown',e=>{if(e.target.closest('button,.cv-properties,.cv-steps'))return;drag=[e.clientX,e.clientY,yaw,pitch];moved=0;vp.setPointerCapture(e.pointerId)});
 vp.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));yaw=drag[2]-dx*.006;pitch=Math.max(-.35,Math.min(.5,drag[3]+dy*.004))});
 vp.addEventListener('lostpointercapture',()=>{drag=null});
 const ray=new THREE.Raycaster();
 vp.addEventListener('pointerup',e=>{const was=drag;drag=null;if(!was||moved>5)return;const r=vp.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},C);
  let target;
  if(scene==='desk'){
   const visibleParts=groups.desk.children.filter(g=>g.visible);
   const hit=ray.intersectObjects(visibleParts,true).find(({object})=>object.visible);
   // Screen pixels, keys and book covers inherit the Properties of their part.
   target=hit?.object.parent.userData.m;
  }else{
   const hit=ray.intersectObjects(groups[scene].children.map(g=>g.userData&&g.userData.m).filter(m=>m&&m.userData.p&&m.visible&&m.parent.visible))[0];
   target=hit?.object;
  }
  clear();if(!target?.userData.p)return;
  pick=target;pick.material=sel;showProperties()});
 const showProperties=()=>{props.innerHTML=`<header>Properties<button aria-label="${esc(T[lang].close)}">×</button></header>`+Object.entries(pick.userData.p).map(([k,v])=>`<div><span>${esc(k)}</span>${esc(v)}</div>`).join('');props.hidden=false};
 refreshProperties=()=>{if(pick)showProperties()};
 props.addEventListener('click',e=>{if(e.target.closest('button'))clear()});
 const size=()=>{const w=vp.clientWidth,h=vp.clientHeight;R.setSize(w,h,false);C.aspect=w/h;C.fov=w<h?44:32;C.updateProjectionMatrix()};
 const ro=new ResizeObserver(size);ro.observe(vp);size();
  const loop=now=>{const t=reduce?99:(now-t0)/1000,idle=reduce?0:now/1000;
  const [vp00,vt0]=views[scene],portraitLogo=logoRadius[scene]&&C.aspect<1,lift=portraitLogo?V(0,logoRadius[scene]*.3,0):V(0,0,0),vp0=vp00.clone().add(lift),vt=vt0.clone().add(lift);camTgt.lerp(vt,.06);
  const off=vp0.clone().sub(vt);
  let rad=off.length()*(C.aspect<1?1.5:1);
  // The 44° portrait view already adds vertical room. Back away when width limits the desk.
  if(scene==='desk'&&C.aspect>0&&C.aspect<1) rad=off.length()*Math.max(1,.72/C.aspect);
  let formaxFit=0;const logoR=logoRadius[scene];
  if(logoR&&C.aspect>0){
   const slope=(C.aspect<1?.56:.82)*Math.tan(C.fov*Math.PI/360)*Math.min(1,C.aspect);
   formaxFit=logoR/Math.sin(Math.atan(slope));
   rad=formaxFit;
  }
  const a0=Math.atan2(off.x,off.z)+yaw+(drag||reduce?0:Math.sin(idle*.25)*.12),e0=Math.asin(off.y/rad)+pitch;
  const nextCamPos=V(Math.sin(a0)*Math.cos(e0)*rad,Math.sin(e0)*rad,Math.cos(a0)*Math.cos(e0)*rad).add(vt);
  camPos.lerp(nextCamPos,.08);
  if(scene==='desk'&&previousScene!==scene){
   camTgt.copy(vt);
   camPos.copy(nextCamPos);
  }
  if(logoR){
   camTgt.copy(vt);
   const distanceSquared=camPos.distanceToSquared(vt);
   if(previousScene!==scene||distanceSquared<1e-8){
    camPos.copy(nextCamPos);
   }else if(distanceSquared<formaxFit*formaxFit){
    camPos.sub(vt).setLength(formaxFit).add(vt);
   }
  }
  previousScene=scene;
  C.position.copy(camPos);C.lookAt(camTgt);
  for(const g of groups[scene].children){const u=g.userData;
   if(scene==='json'){const k=ease(cl((t-u.l*.4)/.9));if(!u.home)u.home=g.position.clone();g.position.lerpVectors(u.from,u.home,k);g.visible=k>0;g.rotation.y=(1-k)*1.5}
   else if(scene==='mep'){const k=ease(cl((t-u.l)/.6));g.visible=k>0;if(u.kind==='grow')g.scale.set(1,k||.001,1);else g.scale.setScalar(k||.001)}
   else if(scene==='ifc'){const p=cl((t-u.l*.25)/.5),k=ease(cl((t-1.8-u.l*.3)/.6));g.visible=p>0;u.pts.material.opacity=1-k;u.pts.visible=k<1;u.m.visible=k>0;u.m.scale.setScalar(k||.001)}
   else if(u.kind==='fly'){const k=ease(cl((t-u.l)/.8));if(!u.home)u.home=g.position.clone();g.position.lerpVectors(u.from,u.home,k);g.position.y+=Math.sin(t*1.4+u.bob)*.12*k;g.visible=k>0;g.scale.setScalar(.3+.7*k);g.rotation.y=Math.sin(t*.8+u.bob)*.15}
   else if(u.kind==='sel'||u.kind==='kid'){}
   else{const k=ease(cl((t-u.l*.4)/.55));g.visible=k>0;(u.kind==='col'||u.kind==='grow')?g.scale.set(1,k||.001,1):g.scale.setScalar(scene==='frame'?.6+.4*k:(k||.001))}
   if(u.tick)u.tick(t)}
  if(groups[scene].userData.tick)groups[scene].userData.tick(t);
  R.render(S,C);requestAnimationFrame(loop)};
 const applyTheme = () => {
  const night = document.documentElement.dataset.theme === 'night';
  const styles = getComputedStyle(vp);
  const token = name => styles.getPropertyValue(name).trim();
  me.color.setStyle(token('--orange'));
  sel.color.copy(me.color);
  sel.emissive.copy(me.color).multiplyScalar(.22);
  pipe.color.setStyle(token('--blue'));
  sky.groundColor.setStyle(token('--paper-2'));
  sky.intensity = night ? 1.15 : .75;
  sun.color.set(night ? 0xb3d0ff : 0xfff4e6);
  sun.intensity = night ? 1.3 : 1.5;
  concrete.color.set(night ? 0x8da6c2 : 0xc1ad99);
  slab.color.set(night ? 0x9bb1c9 : 0xd7c6b4);
  steel.color.set(night ? 0x7796bc : 0x4a5566);
  grid.material.color.setStyle(token('--blue'));
  grid.material.opacity = night ? .32 : .18;
 };
 new MutationObserver(applyTheme).observe(document.documentElement, {
  attributes:true, attributeFilter:['data-theme']
 });
 applyTheme();
 requestAnimationFrame(loop);
 return true;
 }
}
