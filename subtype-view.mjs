import {CREATURE_TYPES,subtypesFor,subtypeSummary} from './creature-catalog.mjs';
export function subtypeNamesHTML(type,query,esc){
 const q=String(query||'').trim().toLowerCase().slice(0,100),rows=subtypesFor(type).filter(r=>!q||r.name.toLowerCase().includes(q));
 return '<p role="status">'+rows.length+' / '+subtypesFor(type).length+' subtypes</p><ul class="subtype-name-list">'+rows.map(r=>'<li>'+esc(r.name)+'</li>').join('')+'</ul>';
}
export function subtypeCatalogHTML(type,{esc,action}){
 type=CREATURE_TYPES.includes(type)?type:'Beast';
 return '<p>Each new lineage draws one subtype for its first Type and one for its second Type. The first anchors its body; the second gives it a specific transformation. Both selections stay with the lineage through all three forms.</p><div class="subtype-controls"><label>Type<select id="subtype-catalog-type">'+CREATURE_TYPES.map(t=>'<option '+(t===type?'selected ':'')+'value="'+t+'">'+t+' · '+subtypesFor(t).length+'</option>').join('')+'</select></label><label>Find a subtype<input id="subtype-catalog-search" type="search" maxlength="100" autocomplete="off" placeholder="e.g. wolf, wraith, wyvern"></label></div><div id="subtype-catalog-results">'+subtypeNamesHTML(type,'',esc)+'</div><p class="muted">Beast includes living and extinct animals across major animal groups. Its named references are an expandable catalog, rather than every scientifically described species.</p>'+action('subtype-planner','Plan a new lineage');
}
export function subtypeOptionsHTML(type,esc){return '<option value="random">Random subtype</option>'+subtypesFor(type).map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('');}
export function subtypePlannerHTML({esc,action}){
 const typeSelect=(role,selected)=>'<label>'+ (role==='base'?'First Type':'Second Type')+'<select id="subtype-plan-'+role+'-type">'+CREATURE_TYPES.map(t=>'<option value="'+t+'" '+(t===selected?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Subtype<select id="subtype-plan-'+role+'">'+subtypeOptionsHTML(selected,esc)+'</select></label>';
 return '<p>Leave both subtype selectors on Random to use the normal generation process. Choosing subtypes fixes the concept before naming and artwork; it grants no extra stat budget.</p><div class="subtype-controls">'+typeSelect('base','Dragon')+typeSelect('alter','Undead')+'</div>'+action('subtype-preview','Preview lineage');
}
export function subtypePreviewHTML(sp,{esc,action}){
 return '<p><b>'+esc(sp.base+' / '+sp.alter)+'</b></p><p>'+esc(subtypeSummary(sp))+'</p><p>'+esc(sp.description)+'</p><ol>'+sp.design.formPlans.map(p=>'<li><b>'+esc(p.name)+'</b> · '+esc(p.description)+'</li>').join('')+'</ol><p>Artwork must finish and pass the normal review for all three forms before this lineage can appear in the world. Artwork generation uses your configured provider.</p>'+action('subtype-queue','Queue finished artwork')+action('subtype-planner','Change selections');
}
