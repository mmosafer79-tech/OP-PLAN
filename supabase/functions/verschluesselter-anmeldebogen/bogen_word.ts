// Baut den Anmeldebogen Skoliosenchirurgie (Layout B) als echtes OOXML-.docx mit
// klickbaren Word-Inhaltssteuerelementen (Kästchen, Datumsauswahl, Textfelder).
// Gleiche Feld-IDs wie im Formular anmeldebogen.html (collect()).
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, BorderStyle, AlignmentType, VerticalAlign, Tab, ImageRun, HeightRule, TableLayoutType,
} from "npm:docx@9";
import JSZip from "npm:jszip@3";
import { LOGO_B64 } from "./logo.ts";

export async function baueWordBogen(b0: Record<string, any>): Promise<Uint8Array> {
  // Datumsfelder kommen aus dem Browser als TT.MM.JJJJ; Word-Datumssteuerelemente brauchen ISO.
  const b: Record<string, any> = { ...b0 };
  for (const k of Object.keys(b)) {
    const m = typeof b[k] === 'string' && /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(b[k]);
    if (m) b[k] = m[3] + '-' + m[2] + '-' + m[1];
  }
const FONT='Arial', SZ=18, NAVY='0A2240', GRAY='5A6B82';
const run = (t,o={}) => new TextRun({ text:t, font:FONT, size:SZ, ...o });
const para = (children,o={}) => new Paragraph({ children:[children].flat(), spacing:{before:0,after:0}, ...o });
const P = (...kids) => para(kids.flat());
const bold = t => run(t,{bold:true});
const lbl  = t => run(t,{size:14,color:GRAY});
const steuer: any[] = [];
const ctl = (o: any,color='000000') => { steuer.push(o); return new TextRun({ text:'⟦'+(steuer.length-1)+'⟧', font:FONT, size:SZ, color }); };
const MULTI = new Set(['o_diagnose','o_op1','f_implantat','m_allergien','m_sonst']);
const WIDE  = new Set(['p_name','p_mail','p_ort','p_mobil','p_fest','f_arzt','f_tel','o_operateur']);
const cbk = id => [ ctl({k:'cb', id, on:!!b[id]}) ];
const cb  = (label,id,gap='   ') => [ ...cbk(id), run(' '+label+gap) ];
const fld = (id,n=10) => ctl({k:'tx', id, v:b[id]||'', ph:(MULTI.has(id)||WIDE.has(id))?'':'_'.repeat(n), multi:MULTI.has(id)}, NAVY);
const dt  = id => ctl({k:'dt', id, v:b[id]||''}, NAVY);

const L1 = { style:BorderStyle.SINGLE, size:4, color:'9AA8BD' };
const B1 = { style:BorderStyle.SINGLE, size:6, color:'000000' };
const BN = { style:BorderStyle.NONE, size:0, color:'FFFFFF' };
const noB   = { top:BN,bottom:BN,left:BN,right:BN };
const lineB = { top:BN,bottom:L1,left:BN,right:BN };
const topB  = { top:L1,bottom:BN,left:BN,right:BN };
const boxB  = { top:B1,bottom:B1,left:B1,right:B1 };
function cell(children,w,o={}){
  return new TableCell({ width:{size:w,type:WidthType.DXA}, borders:o.b||noB, columnSpan:o.span, rowSpan:o.rows,
    verticalAlign:o.va||VerticalAlign.CENTER, margins:{top:o.mt??25,bottom:o.mb??25,left:o.ml??60,right:o.mr??60},
    children:[children].flat().map(c => (c instanceof Paragraph || c instanceof Table) ? c : para(c)) });
}
const row = (cells,h) => new TableRow({ children:cells, cantSplit:true, height:h?{value:h,rule:HeightRule.ATLEAST}:undefined });
const table = (widths,rows) => new Table({ width:{size:widths.reduce((a,c)=>a+c,0),type:WidthType.DXA}, columnWidths:widths, rows, layout:TableLayoutType.FIXED });
const band = (n,t) => new Paragraph({ children:[ run(n+'   ',{bold:true,color:'FFFFFF',size:17,shading:{type:'clear',fill:NAVY,color:'auto'}}), run('  '+t.toUpperCase(),{bold:true,color:NAVY,size:18}) ],
  border:{bottom:{style:BorderStyle.SINGLE,size:10,color:NAVY,space:1}}, spacing:{before:90,after:40} });
const sub = (t,before=70) => new Paragraph({ children:[run(t,{bold:true,color:NAVY,size:15})], spacing:{before,after:10} });
const field = (label,content) => [ para(lbl(label)), para(content) ];
const FW = 10200, C=AlignmentType.CENTER, TOP=VerticalAlign.TOP;

/* ---------- Kopf ---------- */
const logo = Uint8Array.from(atob(LOGO_B64), c => c.charCodeAt(0));
const head = table([3000,4400,2800],[ row([
  cell(para(new ImageRun({ type:'png', data:logo, transformation:{width:128,height:43} })),3000),
  cell([ para(run('Skoliosenchirurgie',{bold:true,size:32})), para(run('Anmeldung zur Operation / Untersuchung',{size:15,color:GRAY})) ],4400),
  cell([ para(run('VOM ZBM AUSZUFÜLLEN',{size:12,color:GRAY})), P(run('OPV   '),fld('opv',16)), P(run('Aufnahme / OP am   '),dt('kopf_opam')) ],2800,{b:boxB,ml:100}),
]) ]);

/* ---------- 1 Patient ---------- */
const W6=1700;
const pat = table([W6,W6,W6,W6,W6,W6],[
  row([ cell(field('Name, Vorname',fld('p_name')),W6*3,{span:3,b:lineB}), cell(field('Geburtsdatum',dt('p_gebdat')),W6*2,{span:2,b:lineB}),
        cell([para(lbl('Geschlecht')),P(cb('w','p_w','  '),cb('m','p_m'))],W6,{b:lineB}) ]),
  row([ cell(field('PLZ / Ort',fld('p_ort')),W6*3,{span:3,b:lineB}), cell(field('E-Mail',fld('p_mail')),W6*3,{span:3,b:lineB}) ]),
  row([ cell(field('Telefon mobil',fld('p_mobil')),W6*3,{span:3,b:lineB}), cell(field('Telefon Festnetz',fld('p_fest')),W6*3,{span:3,b:lineB}) ]),
]);

/* ---------- 2 Eingriff ---------- */
const E=[1750,8450];
const kk = t => para(run(t,{bold:true,color:NAVY,size:15}));
const eing = table(E,[
  row([ cell(kk('Diagnose'),E[0],{b:lineB}), cell(fld('o_diagnose'),E[1],{b:lineB}) ],330),
  row([ cell(kk('1. Operation / Untersuchung'),E[0],{b:lineB}), cell(fld('o_op1'),E[1],{b:lineB}) ],330),
  row([ cell(kk('Implantat'),E[0],{b:lineB}), cell(fld('f_implantat'),E[1],{b:lineB}) ],330),
  row([ cell(kk('SNZ · Seite · OP'),E[0],{b:lineB}), cell(P(run('SNZ '),fld('o_snz',5),run(' min      '),cb('rechts','o_re'),cb('links','o_li','      '),run('Operateur '),fld('o_operateur')),E[1],{b:lineB}) ],340),
  row([ cell(kk('Lagerung'),E[0],{b:lineB}), cell(P(cb('Bauchlage','l_bauch'),cb('Rücken','l_rueck'),cb('Seitenlage re','l_sre'),cb('Seitenlage li','l_sli')),E[1],{b:lineB}) ],340),
  row([ cell(kk('Zusatz'),E[0],{b:lineB}), cell(P(cb('Cell-Saver','l_cell'),cb('IONM erforderlich','l_ionm'),cb('Single Shot','l_ss')),E[1],{b:lineB}) ],340),
]);

/* ---------- 3 Aufnahme & Planung ---------- */
const A=[5600,4600];
const aufn = table(A,[ row([
  cell([
    sub('Aufnahme',0), P(cb('stationär','a_stat'),cb('ambulant','a_amb'),cb('Behandlungsraum','a_br')),
    sub('Zeitpunkt'),  P(cb('am OP-Tag','a_optag'),cb('1 Tag vor OP','a_1tag'),fld('a_tage',3),run(' '),cb('Tage vor OP','a_tagecb')),
    sub('Aufenthalt'), P(run('Verweildauer ca. '),fld('a_vwd',3),run(' d   '),cb('ICU post OP','a_icu',' '),cb('mit Begleitperson','a_begl')),
    new Paragraph({ children:[lbl('Aufnahmedatum'), new TextRun({children:[new Tab()]}), lbl('OP-Datum')], tabStops:[{type:'left',position:2700}], spacing:{before:90} }),
    new Paragraph({ children:[dt('a_datum'), new TextRun({children:[new Tab()]}), dt('a_opdatum')], tabStops:[{type:'left',position:2700}] }),
  ],A[0],{va:TOP}),
  cell([
    sub('Unterbringung',0), P(cb('Privatversicherung','a_pkv'),cb('Wahlleistung Arzt','a_wla')), P(cb('1 Bett','a_1b'),cb('2 Bett','a_2b')),
    sub('Nebenerkrankung',130), P(cb('rot','nk_rot'),cb('gelb','nk_gelb'),cb('grün','nk_gruen')),
    sub('Rehabilitation',130), P(cb('keine','r_keine','  '),cb('AHB','r_ahb','  '),cb('6 Wochen','r_6w','  '),cb('12 Wochen','r_12w')),
  ],A[1],{va:TOP,ml:200}),
]) ]);

/* ---------- 4 Diagnostik ---------- */
const DG=[800,7150,2250];
const bullets = ['MRT ganze Wirbelsäule','CT ganze Wirbelsäule in Narkose','umfassendes Labor','Röntgen','Traktionsaufnahme','Bending','…'].map(t=>para(run('•  '+t,{size:15}),{indent:{left:100}}));
const dk = (t,content,extra) => row([ cell(kk(t),DG[0],{b:topB}), cell(content,DG[1],{b:topB}), ...(extra||[]) ],330);
const diag = table(DG,[
  row([ cell([],DG[0]), cell(para(lbl('ANFORDERN')),DG[1]), cell(para(lbl('NARKOSEABKLÄRUNG')),DG[2],{ml:150}) ]),
  row([ cell(kk('Röntgen'),DG[0],{b:topB}), cell(P(cb('HWS','d_hws',' '),cb('LWS','d_lws',' '),cb('PAN (Ganzwirbelsäule)','d_pan',' '),cb('Bending','d_bend',' '),cb('Funktion','d_funk',' '),cb('Traktion','d_trak')),DG[1],{b:topB}),
        cell([ P(cb('nach Standard','d_narkose_std')), ...bullets ],DG[2],{rows:5,va:TOP,ml:150,b:{top:L1,bottom:BN,left:L1,right:BN}}) ],330),
  row([ cell(kk('CT'),DG[0],{b:topB}), cell(P(cb('HWS','d_ct_hws'),cb('BWS','d_ct_bws'),cb('LWS','d_ct_lws')),DG[1],{b:topB}) ],330),
  row([ cell(kk('MRT'),DG[0],{b:topB}), cell(P(cb('HWS','d_mrt_hws'),cb('BWS','d_mrt_bws'),cb('LWS','d_mrt_lws')),DG[1],{b:topB}) ],330),
  row([ cell(kk('Weitere'),DG[0],{b:topB}), cell(P(cb('Myelographie','d_myelo'),cb('diagn. Infiltration','d_infil')),DG[1],{b:topB}) ],330),
  row([ cell(kk('Labor'),DG[0],{b:topB}), cell(P(cb('BG inkl. AK','d_bg',' '),cb('EK','d_ekcb',' '),fld('d_ek',3),run('  '),cb('Standard inkl. CRP','d_crp',' '),run('weitere '),fld('d_lab_frei',6),run(' '),...cbk('d_lab_freicb')),DG[1],{b:topB}) ],330),
]);

/* ---------- 5 Medikamente / Allergien ---------- */
const Y=[2500,650,650];
const yn = (name,j,n) => row([ cell(para(run(name,{size:19})),Y[0],{b:topB}), cell(para(cbk(j),{alignment:C}),Y[1],{b:topB}), n?cell(para(cbk(n),{alignment:C}),Y[2],{b:topB}):cell([],Y[2],{b:topB}) ]);
const ynTab = table(Y,[
  row([ cell(para(lbl('ABSETZEN?')),Y[0]), cell(para(lbl('JA'),{alignment:C}),Y[1]), cell(para(lbl('NEIN'),{alignment:C}),Y[2]) ]),
  yn('ASS','m_ass_j','m_ass_n'), yn('Metformin','m_met_j','m_met_n'), yn('GLP-1','m_glp_j','m_glp_n'), yn('OAK','m_oak_j','m_oak_n'), yn('Marcumar – Bridging','m_marc_br',null),
]);
const M=[4000,6200];
const meds = table(M,[ row([
  cell([ P(cb('Pat. nimmt keine Medikamente','m_keine')), new Paragraph({children:[],spacing:{after:30}}), ynTab ],M[0],{va:TOP,ml:0}),
  cell([ ...field('Allergien',fld('m_allergien')),
         new Paragraph({children:[bold('Herzschrittmacher   '),cb('SM-Kontrolle','m_sm'),cb('Kard.-Abklärung','m_kard')].flat(),spacing:{before:90}}),
         new Paragraph({children:[bold('Präop. abführen   '),cb('stationär','m_abf_stat'),cb('zuhause','m_abf_zh')].flat(),spacing:{before:50}}),
         new Paragraph({children:[lbl('Medikamente / sonstiges')],spacing:{before:90}}), para(fld('m_sonst')) ],M[1],{va:TOP,ml:200}),
]) ]);

/* ---------- Fuß ---------- */
const FT=[4800,400,5000];
const foot = [
  new Paragraph({ children:[], spacing:{before:80} }),
  table(FT,[ row([ cell(field('Anordnender Arzt (Druckschrift)',fld('f_arzt')),FT[0],{b:lineB}), cell([],FT[1]), cell(field('Tel. / WLAN für Rückfragen',fld('f_tel')),FT[2],{b:lineB}) ]) ]),
  new Paragraph({ children:[run('_'.repeat(50))], spacing:{before:200} }),
  P(lbl('Unterschrift anordnender Arzt')),
];
/* ---------- Marker -> echte Inhaltssteuerelemente ---------- */
const esc = (t: any) => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let sdtId = 1000;
const rpr = (color,font) => `<w:rPr><w:rFonts w:ascii="${font||FONT}" w:hAnsi="${font||FONT}" w:eastAsia="${font||FONT}" w:cs="${font||FONT}"/><w:color w:val="${color}"/><w:sz w:val="${font?30:SZ}"/></w:rPr>`;
function sdt(o: any){
  const id = ++sdtId, head = `<w:alias w:val="${esc(o.id)}"/><w:tag w:val="${esc(o.id)}"/><w:id w:val="${id}"/>`;
  if (o.k === 'cb') {
    return `<w:sdt><w:sdtPr>${head}<w14:checkbox><w14:checked w14:val="${o.on?1:0}"/>`
      + `<w14:checkedState w14:val="2612" w14:font="MS Gothic"/><w14:uncheckedState w14:val="2610" w14:font="MS Gothic"/></w14:checkbox></w:sdtPr>`
      + `<w:sdtContent><w:r>${rpr('000000','MS Gothic')}<w:t>${o.on?'☒':'☐'}</w:t></w:r></w:sdtContent></w:sdt>`;
  }
  if (o.k === 'dt') {
    const has = !!o.v, shown = has ? o.v.split('-').reverse().join('.') : 'TT.MM.JJJJ';
    return `<w:sdt><w:sdtPr>${head}${has?'':'<w:showingPlcHdr/>'}`
      + `<w:date${has?` w:fullDate="${o.v}T00:00:00Z"`:''}><w:dateFormat w:val="dd.MM.yyyy"/><w:lid w:val="de-DE"/>`
      + `<w:storeMappedDataAs w:val="dateTime"/><w:calendar w:val="gregorian"/></w:date></w:sdtPr>`
      + `<w:sdtContent><w:r>${rpr(has?'0A2240':'999999')}<w:t xml:space="preserve">${shown}</w:t></w:r></w:sdtContent></w:sdt>`;
  }
  const has = !!o.v, shown = has ? o.v : (o.ph || 'Text eingeben');
  return `<w:sdt><w:sdtPr>${head}${has?'':'<w:showingPlcHdr/>'}<w:text${o.multi?' w:multiLine="1"':''}/></w:sdtPr>`
    + `<w:sdtContent><w:r>${rpr(has?'0A2240':'999999')}<w:t xml:space="preserve">${esc(shown)}</w:t></w:r></w:sdtContent></w:sdt>`;
}
async function inhaltssteuerelemente(buf: Uint8Array){
  const zip = await JSZip.loadAsync(buf);
  let xml = await zip.file('word/document.xml').async('string');
  let n = 0;
  xml = xml.replace(/<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t[^>]*>⟦(\d+)⟧<\/w:t><\/w:r>/g,
    (_: string, i: string) => { n++; return sdt(steuer[+i]); });
  if (!/xmlns:w14=/.test(xml)) xml = xml.replace('<w:document ','<w:document xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" ');
  zip.file('word/document.xml', xml);
  if (n !== steuer.length || /⟦/.test(xml)) throw new Error('Inhaltssteuerelemente unvollständig: '+n+' von '+steuer.length);
  return zip.generateAsync({ type:'uint8array', compression:'DEFLATE' });
}


const doc = new Document({
  creator:'OP-Planung', title:'Anmeldebogen Skoliosenchirurgie',
  styles:{ default:{ document:{ run:{ font:FONT, size:SZ } } } },
  sections:[{ properties:{ page:{ size:{width:11906,height:16838}, margin:{top:500,bottom:420,left:850,right:850} } },
    children:[ head, band('1','Patient'), pat, band('2','Eingriff / Untersuchung'), eing, band('3','Aufnahme & Planung'), aufn,
               band('4','Diagnostik'), diag, band('5','Medikamente / Allergien'), meds, ...foot ] }]
});
  return await inhaltssteuerelemente(await Packer.toBuffer(doc));
}
