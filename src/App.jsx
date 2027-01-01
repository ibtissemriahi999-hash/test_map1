import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import shp from 'shpjs';
import * as XLSX from 'xlsx';
import { MapContainer, TileLayer, GeoJSON, LayersControl, ZoomControl, useMap } from 'react-leaflet';
import { Activity, CalendarDays, CircleHelp, Filter, Flower2, Layers3, Leaf, Map as MapIcon, MapPin, Menu, RefreshCw, Search, SlidersHorizontal, Trees, X, Download, AlertTriangle } from 'lucide-react';

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const MONTH_ALIASES = {
  janvier:1, janv:1, fevrier:2, fevr:2, fev:2, mars:3, avril:4, avr:4,
  mai:5, juin:6, juillet:7, juil:7, aout:8, aou:8, septembre:9, sept:9,
  octobre:10, oct:10, novembre:11, nov:11, decembre:12, dec:12
};
const COLORS = ['#2f855a','#4776a8','#c28a35','#8b6bb1','#398b91','#a45d49','#6b8e36','#8064a2'];
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const monthNumbers = value => {
  if (value === null || value === undefined || value === '') return [];
  const text = normalize(value);
  const found = [];
  for (const [name,num] of Object.entries(MONTH_ALIASES)) {
    if (text.includes(name) && !found.includes(num)) found.push(num);
  }
  // Accepte aussi les mois saisis sous forme numérique (1 à 12).
  const raw = String(value);
  for (const match of raw.matchAll(/(?:^|[^0-9])(1[0-2]|[1-9])(?:$|[^0-9])/g)) {
    const num = Number(match[1]);
    if (!found.includes(num)) found.push(num);
  }
  return found.sort((a,b)=>a-b);
};
const findColumn = (row, tests) => {
  const keys = Object.keys(row || {});
  for (const test of tests) {
    const key = keys.find(k => test(normalize(k)));
    if (key !== undefined) return row[key];
  }
  return null;
};
const speciesKey = value => {
  let s = normalize(value).replace(/^eucalyptus/,'').replace(/^e/,'');
  return s.replace(/(eucalyptus)?/g,'');
};
const speciesAliases = {
  micotheca:'microtheca', microtheca:'microtheca', salmonophloa:'salmonophloia',
  salmonophloia:'salmonophloia', flocktonia:'flocktoniea', flocktoniea:'flocktoniea',
  brockwayii:'brokwayi', brokwayi:'brokwayi'
};
const canonicalSpecies = value => {
  const k = speciesKey(value);
  return speciesAliases[k] || k;
};
const splitSpecies = value => String(value ?? '').split(/[\\/;,]+/).map(v=>v.trim()).filter(Boolean);

async function loadData() {
  const dataBase = `${import.meta.env.BASE_URL}data/`;
  const [shapeResponse, excelResponse] = await Promise.all([
    fetch(`${dataBase}Localisation1.zip`),
    fetch(`${dataBase}inventaire.xlsx`)
  ]);
  if (!shapeResponse.ok || !excelResponse.ok) {
    const missing = [
      !shapeResponse.ok ? 'Localisation1.zip (Shapefile compressé)' : null,
      !excelResponse.ok ? 'inventaire.xlsx (classeur Excel)' : null
    ].filter(Boolean).join(' et ');
    throw new Error(`Fichier source introuvable : ${missing}. Ajoutez-le dans le dossier public/data du dépôt GitHub, puis rechargez la page.`);
  }

  const [shapeBuffer, excelBuffer] = await Promise.all([
    shapeResponse.arrayBuffer(),
    excelResponse.arrayBuffer()
  ]);

  const shapeResult = await shp(shapeBuffer);
  const geojson = Array.isArray(shapeResult)
    ? shapeResult[0]
    : (shapeResult?.features ? shapeResult : Object.values(shapeResult || {}).find(v => v?.features));
  if (!geojson?.features) throw new Error('Le ZIP ne contient pas un Shapefile polygonal lisible (Localisation1).');

  const workbook = XLSX.read(excelBuffer, { type: 'array', cellDates: true });
  const readSheet = name => {
    const sheetName = workbook.SheetNames.find(n => normalize(n) === normalize(name));
    return sheetName ? XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null }) : [];
  };
  const inventaire = readSheet('Feuil1');
  const especes = readSheet('Feuil2');
  if (!inventaire.length || !especes.length) {
    throw new Error('Le classeur Excel doit contenir les feuilles Feuil1 (inventaire) et Feuil2 (espèces et floraison).');
  }
  const parcelCodes = new Set(geojson.features.map(f =>
    normalize(f.properties?.ID2 ?? f.properties?.code_parcelle)
  ).filter(Boolean));
  return {
    geojson,
    inventaire,
    especes,
    meta: { parcel_code_count: parcelCodes.size }
  };
}

function FitBounds({features}) {
  const map = useMap();
  useEffect(() => {
    if (features?.length) {
      const layer = L.geoJSON({type:'FeatureCollection',features});
      if (layer?.getBounds().isValid()) map.fitBounds(layer.getBounds(), {padding:[30,30],maxZoom:14});
    }
  }, [features,map]);
  return null;
}

function App() {
  const [dataset,setDataset] = useState(null);
  const [loadError,setLoadError] = useState('');
  const [species,setSpecies] = useState([]);
  const [months,setMonths] = useState([]);
  const [year,setYear] = useState('Toutes');
  const [query,setQuery] = useState('');
  const [activeTab,setActiveTab] = useState('carte');
  const [showFilters,setShowFilters] = useState(true);
  const [selected,setSelected] = useState(null);

  useEffect(() => { loadData().then(setDataset).catch(e=>setLoadError(e.message)); }, []);

  const lookup = useMemo(() => {
    if (!dataset) return {};
    const map = new Map();
    for (const row of dataset.inventaire || []) {
      const key = normalize(row.code_parcelle || row['ID parcelle']);
      if (key) map.set(key,row);
    }
    return map;
  },[dataset]);

  const speciesInfo = useMemo(() => {
    const map = new Map();
    for (const row of dataset?.especes || []) {
      // Les intitulés peuvent varier selon les espaces, accents et formulations du classeur.
      const nameValue = findColumn(row, [
        k => k === 'nom' || k === 'espece' || k === 'nomespece' || k === 'nomspecies',
        k => (k.includes('nom') || k.includes('espece') || k.includes('species')) && !k.includes('nombre')
      ]);
      const periodValue = findColumn(row, [
        k => k.includes('periode') && k.includes('floraison'),
        k => k.includes('mois') && k.includes('floraison'),
        k => k.includes('floraison')
      ]);
      const name = String(nameValue ?? '').trim();
      const key = canonicalSpecies(name);
      if (key) map.set(key,{name,months:monthNumbers(periodValue),period:periodValue || 'Non renseignée',pollen:findColumn(row,[k=>k==='pollen']),nectar:findColumn(row,[k=>k==='nectar'])});
    }
    return map;
  },[dataset]);

  const prepared = useMemo(() => {
    if (!dataset?.geojson?.features) return [];
    return dataset.geojson.features.map((feature,index) => {
      const code = feature.properties?.code_parcelle || feature.properties?.ID2 || '';
      const row = lookup.get(normalize(code)) || null;
      const names = splitSpecies(row?.['Type des espèces ' ] ?? row?.['Type des espèces']);
      const keys = [...new Set(names.map(canonicalSpecies).filter(Boolean))];
      const flowering = [...new Set(keys.flatMap(k=>speciesInfo.get(k)?.months || []))].sort((a,b)=>a-b);
      const date = row?.['Date'] || row?.['Date '];
      const y = date ? String(date).slice(0,4) : '';
      const rawArea = row?.Superficie ?? feature.properties?.superficie;
      const area = rawArea === null || rawArea === undefined || rawArea === '' ? null : Number(rawArea);
      return {...feature,properties:{...feature.properties,code_parcelle:code,inventory:row,speciesNames:names,speciesKeys:keys,floweringMonths:flowering,year:y,area:Number.isFinite(area)?area:null,_key:code+'-'+index}};
    });
  },[dataset,lookup,speciesInfo]);

  const speciesList = useMemo(() => {
    const keys = new Set(prepared.flatMap(f=>f.properties.speciesKeys));
    return [...keys].map(k=>({key:k,label:speciesInfo.get(k)?.name || k})).sort((a,b)=>a.label.localeCompare(b.label,'fr'));
  },[prepared,speciesInfo]);
  const years = useMemo(()=>[...new Set(prepared.map(f=>f.properties.year).filter(Boolean))].sort((a,b)=>b.localeCompare(a)),[prepared]);

  const filtered = useMemo(()=>prepared.filter(f=>{
    const p=f.properties;
    const speciesOK=!species.length || species.some(s=>p.speciesKeys.includes(s));
    const monthsOK=!months.length || months.some(m=>p.speciesKeys.some(k=>(speciesInfo.get(k)?.months || []).includes(Number(m))));
    const yearOK=year==='Toutes' || p.year===year;
    const queryOK=!query || normalize(p.code_parcelle).includes(normalize(query)) || normalize(p.inventory?.['Région '] ?? p.inventory?.Région).includes(normalize(query));
    return speciesOK && monthsOK && yearOK && queryOK;
  }),[prepared,species,months,year,query,speciesInfo]);

  const matchedCodes = useMemo(()=>new Set(prepared.filter(f=>f.properties.inventory).map(f=>normalize(f.properties.code_parcelle))).size,[prepared]);
  const allCodes = dataset?.meta?.parcel_code_count || 0;
  const inventoryCodes = dataset?.inventaire?.length || 0;
  const unmatched = prepared.filter(f=>!f.properties.inventory).length;
  // Les surfaces Excel sont vides dans le fichier source : aucune surface calculée n'est affichée.
  const displayedSpecies = new Set(filtered.flatMap(f=>f.properties.speciesKeys)).size;
  const toggle=(list,set,value)=>set(list.includes(value)?list.filter(v=>v!==value):[...list,value]);
  const reset=()=>{setSpecies([]);setMonths([]);setYear('Toutes');setQuery('');setSelected(null);};
  const onEachFeature=(feature,layer)=>{
    const p=feature.properties, row=p.inventory || {};
    const speciesText=p.speciesNames.join(', ') || 'Non renseignée';
    const floweringText=p.floweringMonths.map(m=>MONTHS[m-1]).join(', ') || 'Non renseignée';
    const safe = v => String(v ?? 'Non renseigné').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    layer.bindPopup(`<div class="parcel-popup"><strong>${safe(p.code_parcelle)}</strong><span>Région : ${safe(row['Région '] ?? row.Région)}</span><span>Espèces : ${safe(speciesText)}</span><span>Floraison : ${safe(floweringText)}</span><span>Année de collecte : ${safe(p.year)}</span><span>Surface source : ${safe(p.area)}</span><span>État des arbres : ${safe(row['Etat des arbres'] ?? row['Etat des arbres '])}</span></div>`);
    layer.on({click:()=>setSelected(p)});
  };

  if (loadError) return <div className="load-screen"><AlertTriangle/><h2>Erreur de chargement des données</h2><p>{loadError}</p><button onClick={()=>location.reload()}>Réessayer</button></div>;
  if (!dataset) return <div className="load-screen"><Trees/><h2>ForestMap</h2><p>Chargement des parcelles forestières et des données de floraison…</p></div>;

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Trees size={23}/></div><div><strong>Forest<span>Map</span></strong><small>OBSERVATOIRE DES PARCELLES FORESTIÈRES</small></div></div>
      <nav className="topnav"><button className={activeTab==='carte'?'nav-item active':'nav-item'} onClick={()=>setActiveTab('carte')}><MapIcon size={16}/> Carte</button><button className={activeTab==='statistiques'?'nav-item active':'nav-item'} onClick={()=>setActiveTab('statistiques')}><Activity size={16}/> Statistiques</button></nav>
      <div className="top-actions"><span className="demo-tag"><span/> DONNÉES RÉELLES · SOURCE EXCEL + SHAPEFILE</span><button className="icon-btn" title="Aide"><CircleHelp size={18}/></button><div className="avatar">F</div></div>
    </header>
    <main className="workspace">
      <aside className={showFilters?'sidebar':'sidebar collapsed'}>
        <div className="sidebar-heading"><div><span className="eyebrow">EXPLORATION</span><h1>Parcelles forestières</h1><p>Explorez les parcelles, les espèces et les périodes de floraison.</p></div><button className="icon-btn mobile-close" onClick={()=>setShowFilters(false)}><X size={18}/></button></div>
        <div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Code parcelle ou région…"/></div>
        <div className="filter-title"><SlidersHorizontal size={16}/><strong>Filtres cartographiques</strong><button onClick={reset} className="reset-link">Réinitialiser</button></div>
        <section className="filter-section"><label>ESPÈCE / TYPE D’ARBRE</label><div className="choice-list">{speciesList.map((s,i)=><label className="choice" key={s.key}><input type="checkbox" checked={species.includes(s.key)} onChange={()=>toggle(species,setSpecies,s.key)}/><span className="color-dot" style={{background:COLORS[i%COLORS.length]}}/><span>{s.label}</span><small>{prepared.filter(f=>f.properties.speciesKeys.includes(s.key)).length}</small></label>)}</div></section>
        <section className="filter-section"><label>MOIS DE FLORAISON</label><div className="month-grid">{MONTHS.map((m,i)=><button key={m} className={months.includes(String(i+1))?'month selected':'month'} onClick={()=>toggle(months,setMonths,String(i+1))}>{m.slice(0,3)}</button>)}</div><p className="hint">Les parcelles sont retenues si au moins une espèce fleurit pendant un mois choisi.</p></section>
        <section className="filter-section"><label><CalendarDays size={13}/> ANNÉE DE COLLECTE</label><select className="year-select" value={year} onChange={e=>setYear(e.target.value)}><option>Toutes</option>{years.map(y=><option key={y}>{y}</option>)}</select></section>
        <div className="filter-summary"><div className="summary-icon"><Filter size={17}/></div><div><strong>{filtered.length} polygone{filtered.length>1?'s':''} affiché{filtered.length>1?'s':''}</strong><small>{new Set(filtered.map(f=>normalize(f.properties.code_parcelle))).size} codes parcelles</small></div></div>
        <div className="sidebar-bottom"><span className="status-dot"/> Données importées · EPSG:4326 <span className="version">v1.0</span></div>
      </aside>
      <section className="main-panel">
        {activeTab==='carte'?<><div className="map-toolbar"><div className="map-title"><button className="icon-btn filter-toggle" onClick={()=>setShowFilters(!showFilters)}><Menu size={18}/></button><div><h2>Carte interactive</h2><p><MapPin size={13}/> Localisation issue du Shapefile <span className="live-dot"/></p></div></div><div className="map-tools"><span className="result-count">{filtered.length} polygones</span><button className="tool-btn" onClick={reset}><RefreshCw size={15}/> Effacer</button></div></div>
          <div className="map-wrap"><MapContainer center={[33.9,10.1]} zoom={10} zoomControl={false} className="forest-map"><LayersControl position="topright"><LayersControl.BaseLayer checked name="Plan OpenStreetMap"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/></LayersControl.BaseLayer><LayersControl.BaseLayer name="Relief"><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"/></LayersControl.BaseLayer></LayersControl><ZoomControl position="bottomright"/>{filtered.length>0&&<><GeoJSON key={filtered.map(f=>f.properties._key).join('|')} data={{type:'FeatureCollection',features:filtered}} style={f=>({color:COLORS[Math.max(0,speciesList.findIndex(s=>s.key===f.properties.speciesKeys[0]))%COLORS.length],weight:1.7,fillColor:COLORS[Math.max(0,speciesList.findIndex(s=>s.key===f.properties.speciesKeys[0]))%COLORS.length],fillOpacity:.4})} onEachFeature={onEachFeature}/><FitBounds features={filtered}/></>}</MapContainer>
            <div className="map-legend"><strong><Layers3 size={14}/> LÉGENDE · ESPÈCES</strong>{speciesList.slice(0,8).map((s,i)=><span key={s.key}><i style={{background:COLORS[i%COLORS.length]}}/>{s.label}</span>)}{speciesList.length>8&&<small>+ {speciesList.length-8} autres espèces</small>}</div>
            {filtered.length===0&&<div className="empty-map">Aucune parcelle ne correspond à ces filtres.</div>}
            <div className="map-attribution-note">Géométries source : Localisation1.shp</div>
          </div>
          <div className="bottom-strip"><div><span className="strip-icon"><Trees size={16}/></span><div><small>POLYGONES</small><strong>{filtered.length}</strong></div></div><div><span className="strip-icon"><Leaf size={16}/></span><div><small>ESPÈCES</small><strong>{displayedSpecies}</strong></div></div><div className="strip-note">Indicateurs recalculés selon les filtres.</div></div>
        </>:<div className="stats-page"><div className="stats-heading"><span className="eyebrow">VUE D’ENSEMBLE</span><h2>Tableau de bord</h2><p>Statistiques calculées sur les données chargées.</p></div><div className="stat-cards"><article><Trees/><small>POLYGONES</small><strong>{prepared.length}</strong></article><article><Leaf/><small>ESPÈCES</small><strong>{speciesList.length}</strong></article><article><Flower2/><small>CODES PARCELLES</small><strong>{allCodes}</strong></article><article><CalendarDays/><small>ANNÉES</small><strong>{years.length}</strong></article></div><div className="stats-columns"><section className="chart-card"><h3>Polygones par espèce</h3>{speciesList.map((s,i)=>{const n=filtered.filter(f=>f.properties.speciesKeys.includes(s.key)).length;return <div className="bar-row" key={s.key}><span>{s.label}</span><div><i style={{width:(filtered.length?n/filtered.length*100:0)+'%',background:COLORS[i%COLORS.length]}}/></div><b>{n}</b></div>})}</section><section className="chart-card"><h3>Polygones par année</h3>{years.map(y=>{const n=filtered.filter(f=>f.properties.year===y).length;return <div className="bar-row" key={y}><span>{y}</span><div><i style={{width:(filtered.length?n/filtered.length*100:0)+'%',background:'#397653'}}/></div><b>{n}</b></div>})}</section></div><div className="data-quality"><h3><AlertTriangle size={16}/> Contrôle de cohérence des données</h3><p>{prepared.length} géométries · {allCodes} codes distincts dans le Shapefile · {inventoryCodes} lignes dans Feuil1 · {matchedCodes} codes reliés · {unmatched} géométries sans correspondance exacte après normalisation.</p><p>Les 5 codes présents dans Excel mais absents du Shapefile et le code présent uniquement dans le Shapefile sont signalés dans la documentation du dépôt. Les géométries multiples d’un même code sont conservées.</p></div></div>}
      </section>
    </main>
    {selected&&<div className="detail-toast"><button onClick={()=>setSelected(null)}><X size={16}/></button><strong>{selected.code_parcelle}</strong><span>{selected.speciesNames.join(', ') || 'Espèces non renseignées'}</span><small>Floraison : {selected.floweringMonths.map(m=>MONTHS[m-1]).join(', ') || 'Non renseignée'}</small></div>}
    <footer className="footer"><span>ForestMap · Plateforme de consultation forestière</span><span>Source : Shapefile + classeurs Excel fournis</span></footer>
  </div>;
}
export default App;
