import { useMemo, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, LayersControl, ZoomControl, useMap } from 'react-leaflet';
import { Activity, CalendarDays, ChevronDown, CircleHelp, Download, Filter, Flower2, Layers3, Leaf, Map as MapIcon, MapPin, Menu, RefreshCw, Search, SlidersHorizontal, Trees, X } from 'lucide-react';

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const DEMO_PARCELS = [
  { id:'DEMO-001', species:'Eucalyptus', months:[3,4], year:2024, area:12.4, coords:[[33.91,10.05],[33.914,10.061],[33.906,10.069],[33.899,10.058]] },
  { id:'DEMO-002', species:'Pin d’Alep', months:[3,4,5], year:2024, area:8.7, coords:[[33.895,10.08],[33.902,10.092],[33.893,10.101],[33.886,10.09]] },
  { id:'DEMO-003', species:'Acacia', months:[2,3], year:2025, area:6.2, coords:[[33.925,10.085],[33.932,10.097],[33.923,10.106],[33.916,10.094]] },
  { id:'DEMO-004', species:'Tamaris', months:[4,5,6], year:2025, area:15.1, coords:[[33.875,10.035],[33.883,10.047],[33.875,10.058],[33.867,10.046]] },
  { id:'DEMO-005', species:'Eucalyptus', months:[3,4], year:2025, area:9.8, coords:[[33.94,10.025],[33.948,10.037],[33.939,10.047],[33.931,10.035]] },
  { id:'DEMO-006', species:'Pin d’Alep', months:[4,5], year:2023, area:11.3, coords:[[33.86,10.09],[33.868,10.102],[33.859,10.112],[33.851,10.1]] }
];
const COLORS = {'Eucalyptus':'#2f855a','Pin d’Alep':'#4776a8','Acacia':'#c28a35','Tamaris':'#8b6bb1'};
const featureCollection = (items) => ({ type:'FeatureCollection', features:items.map(p=>({type:'Feature',properties:{...p, mois:p.months.map(m=>MONTHS[m-1]).join(', ')},geometry:{type:'Polygon',coordinates:[[...p.coords.map(([lat,lng])=>[lng,lat]),[p.coords[0][1],p.coords[0][0]]]]}})) });

function FitBounds({data}) {
  const map = useMap();
  useMemo(() => {
    if (!data.length) return;
    const points = data.flatMap(p=>p.coords);
    if (points.length) map.fitBounds(points, {padding:[35,35], maxZoom:14});
  }, [data, map]);
  return null;
}

function ParcelPopup({feature,layer}) {
  const p=feature.properties;
  layer.bindPopup(`<div class="parcel-popup"><strong>${p.id}</strong><span>Espèce : ${p.species}</span><span>Floraison : ${p.mois}</span><span>Collecte : ${p.year}</span><span>Surface : ${p.area} ha</span></div>`);
}

function App() {
  const [species,setSpecies]=useState([]);
  const [months,setMonths]=useState([]);
  const [year,setYear]=useState('Toutes');
  const [query,setQuery]=useState('');
  const [activeTab,setActiveTab]=useState('carte');
  const [showFilters,setShowFilters]=useState(true);
  const [selected,setSelected]=useState(null);
  const filtered=useMemo(()=>DEMO_PARCELS.filter(p=>
    (!species.length || species.includes(p.species)) &&
    (!months.length || months.some(m=>p.months.includes(Number(m)))) &&
    (year==='Toutes' || String(p.year)===year) &&
    (!query || p.id.toLowerCase().includes(query.toLowerCase()))
  ),[species,months,year,query]);
  const speciesList=[...new Set(DEMO_PARCELS.map(p=>p.species))];
  const toggle=(list,set,value)=>set(list.includes(value)?list.filter(v=>v!==value):[...list,value]);
  const reset=()=>{setSpecies([]);setMonths([]);setYear('Toutes');setQuery('');setSelected(null);};
  const geojson=useMemo(()=>featureCollection(filtered),[filtered]);
  const totalArea=filtered.reduce((s,p)=>s+p.area,0);
  const onEachFeature=(feature,layer)=>{ParcelPopup({feature,layer});layer.on({click:()=>setSelected(feature.properties)});};
  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Trees size={23}/></div><div><strong>Forest<span>Map</span></strong><small>OBSERVATOIRE DES PARCELLES FORESTIÈRES</small></div></div>
      <nav className="topnav"><button className={activeTab==='carte'?'nav-item active':'nav-item'} onClick={()=>setActiveTab('carte')}><MapIcon size={16}/> Carte</button><button className={activeTab==='statistiques'?'nav-item active':'nav-item'} onClick={()=>setActiveTab('statistiques')}><Activity size={16}/> Statistiques</button></nav>
      <div className="top-actions"><span className="demo-tag"><span/> MODE DÉMONSTRATION</span><button className="icon-btn" title="Aide"><CircleHelp size={18}/></button><div className="avatar">A</div></div>
    </header>
    <main className="workspace">
      <aside className={showFilters?'sidebar':'sidebar collapsed'}>
        <div className="sidebar-heading"><div><span className="eyebrow">EXPLORATION</span><h1>Parcelles forestières</h1><p>Explorez les peuplements et leurs périodes de floraison.</p></div><button className="icon-btn mobile-close" onClick={()=>setShowFilters(false)}><X size={18}/></button></div>
        <div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un code parcelle…"/></div>
        <div className="filter-title"><SlidersHorizontal size={16}/><strong>Filtres cartographiques</strong><button onClick={reset} className="reset-link">Réinitialiser</button></div>
        <section className="filter-section"><label>ESPÈCE / TYPE D’ARBRE</label><div className="choice-list">{speciesList.map(s=><label className="choice" key={s}><input type="checkbox" checked={species.includes(s)} onChange={()=>toggle(species,setSpecies,s)}/><span className="color-dot" style={{background:COLORS[s]}}/><span>{s}</span><small>{DEMO_PARCELS.filter(p=>p.species===s).length}</small></label>)}</div></section>
        <section className="filter-section"><label>MOIS DE FLORAISON</label><div className="month-grid">{MONTHS.map((m,i)=><button key={m} className={months.includes(String(i+1))?'month selected':'month'} onClick={()=>toggle(months,setMonths,String(i+1))}>{m.slice(0,3)}</button>)}</div><p className="hint">Sélectionnez un ou plusieurs mois.</p></section>
        <section className="filter-section"><label><CalendarDays size={13}/> ANNÉE DE COLLECTE</label><select className="year-select" value={year} onChange={e=>setYear(e.target.value)}><option>Toutes</option>{[...new Set(DEMO_PARCELS.map(p=>p.year))].sort((a,b)=>b-a).map(y=><option key={y}>{y}</option>)}</select></section>
        <div className="filter-summary"><div className="summary-icon"><Filter size={17}/></div><div><strong>{filtered.length} parcelle{filtered.length>1?'s':''} trouvée{filtered.length>1?'s':''}</strong><small>sur {DEMO_PARCELS.length} parcelles de démonstration</small></div></div>
        <div className="sidebar-bottom"><span className="status-dot"/> Données de démonstration <span className="version">v0.1</span></div>
      </aside>
      <section className="main-panel">
        {activeTab==='carte'?<><div className="map-toolbar"><div className="map-title"><button className="icon-btn filter-toggle" onClick={()=>setShowFilters(!showFilters)}><Menu size={18}/></button><div><h2>Carte interactive</h2><p><MapPin size={13}/> Secteur de Gabès · Tunisie <span className="live-dot"/></p></div></div><div className="map-tools"><span className="result-count">{filtered.length} résultats</span><button className="tool-btn" onClick={reset}><RefreshCw size={15}/> Effacer</button></div></div>
          <div className="map-wrap"><MapContainer center={[33.90,10.07]} zoom={12} zoomControl={false} className="forest-map"><LayersControl position="topright"><LayersControl.BaseLayer checked name="Plan OpenStreetMap"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/></LayersControl.BaseLayer><LayersControl.BaseLayer name="Relief"><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"/></LayersControl.BaseLayer></LayersControl><ZoomControl position="bottomright"/>{filtered.length>0&&<><GeoJSON key={filtered.map(p=>p.id).join('-')} data={geojson} style={f=>({color:COLORS[f.properties.species]||'#36734d',weight:2,fillColor:COLORS[f.properties.species]||'#36734d',fillOpacity:.38})} onEachFeature={onEachFeature}/><FitBounds data={filtered}/></>}</MapContainer>
            <div className="map-legend"><strong><Layers3 size={14}/> LÉGENDE</strong>{speciesList.map(s=><span key={s}><i style={{background:COLORS[s]}}/>{s}</span>)}</div>
            {filtered.length===0&&<div className="empty-map">Aucune parcelle ne correspond à ces filtres.</div>}
            <div className="map-attribution-note">Contours et attributs fictifs · démonstration uniquement</div>
          </div>
          <div className="bottom-strip"><div><span className="strip-icon"><Trees size={16}/></span><div><small>PARCELLES AFFICHÉES</small><strong>{filtered.length}</strong></div></div><div><span className="strip-icon"><Leaf size={16}/></span><div><small>ESPÈCES</small><strong>{new Set(filtered.map(p=>p.species)).size}</strong></div></div><div><span className="strip-icon"><Flower2 size={16}/></span><div><small>SURFACE CUMULÉE</small><strong>{totalArea.toFixed(1)} ha</strong></div></div><div className="strip-note">Les indicateurs suivent automatiquement les filtres actifs.</div></div>
        </>:<div className="stats-page"><div className="stats-heading"><span className="eyebrow">VUE D’ENSEMBLE</span><h2>Tableau de bord</h2><p>Indicateurs calculés sur les parcelles actuellement filtrées.</p></div><div className="stat-cards"><article><Trees/><small>PARCELLES</small><strong>{filtered.length}</strong></article><article><Leaf/><small>ESPÈCES</small><strong>{new Set(filtered.map(p=>p.species)).size}</strong></article><article><Flower2/><small>SURFACE TOTALE</small><strong>{totalArea.toFixed(1)} ha</strong></article><article><CalendarDays/><small>ANNÉES</small><strong>{new Set(filtered.map(p=>p.year)).size}</strong></article></div><div className="stats-columns"><section className="chart-card"><h3>Parcelles par espèce</h3>{speciesList.map(s=>{const n=filtered.filter(p=>p.species===s).length;return <div className="bar-row" key={s}><span>{s}</span><div><i style={{width:(filtered.length?n/filtered.length*100:0)+'%',background:COLORS[s]}}/></div><b>{n}</b></div>})}</section><section className="chart-card"><h3>Parcelles par année</h3>{[...new Set(DEMO_PARCELS.map(p=>p.year))].sort().map(y=>{const n=filtered.filter(p=>p.year===y).length;return <div className="bar-row" key={y}><span>{y}</span><div><i style={{width:(filtered.length?n/filtered.length*100:0)+'%',background:'#397653'}}/></div><b>{n}</b></div>})}</section></div></div>}
      </section>
    </main>
    {selected&&<div className="detail-toast"><button onClick={()=>setSelected(null)}><X size={16}/></button><strong>{selected.id}</strong><span>{selected.species} · {selected.year}</span><small>Floraison : {selected.mois}</small></div>}
    <footer className="footer"><span>ForestMap · Plateforme de consultation forestière</span><span>Prototype initial · Les données affichées sont fictives</span></footer>
  </div>;
}
export default App;