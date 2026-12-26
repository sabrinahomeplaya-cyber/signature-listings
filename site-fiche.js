/*
 * La fiche du site dans le générateur (étape 9, 19/11/2026).
 *
 * Le site signature-sc.com montre chaque bien à vendre avec ce que dit son listing, et avec la clé « site » du data.json
 * ANGLAIS pour ce que seul le site dit : l'accroche, l'histoire, les chapitres, la photo de chaque bloc, les équipements,
 * les légendes des photos. Cette section l'écrit, dans le listing EN seulement (le site est en anglais).
 *
 * ⚠️ Deux portes pour les mêmes mots, et aucune n'efface l'autre (ses mots du 19/11/2026 : « Les 2 fonctionnent et se
 * synchronisent ») :
 *   1. sur le site, le mode « Modifier » range une correction dans la base de l'App, f|<bien>|<place> = { v, base },
 *      base étant ce que le listing disait à cet endroit ;
 *   2. ici, à l'ouverture, une correction dont la base est encore ce que dit le listing est reprise dans son champ (ses
 *      points forts aussi, en mode Modifier) ; à la publication elle s'écrit dans le listing, et le site cesse de
 *      l'appliquer d'elle-même. Le dernier qui écrit gagne.
 *
 * ⚠️ Une fiche qui n'a pas pu être lue ne s'écrit jamais : la clé du data.json reste telle quelle (ready faux).
 * Les photos se choisissent parmi celles du listing et s'écrivent par leur NOM de fichier (« 10.jpg ») ; une photo
 * copiée d'un autre site à la publication prend son nouveau nom (copiedPhotos du générateur). Une photo qu'elle a changée sur
 * le site (30/11/2026) s'affiche ici à sa place, et la prend dans le listing à la publication (look, writePhotos).
 * Lu par generator.html : Fiche.load(data) dans showResult, Fiche.read() dans publishData, Fiche.changed() et
 * Fiche.saved() dans publishToGitHub.
 * « Préparer la fiche avec Claude » (20/11/2026) remplit toute la section d'après le listing et ses photos : prepare().
 */
(function () {
  var CONTENU = 'https://property.management.signature-sc.com/partage/contenu?js=1'
  var st = null, ready = false, baseline = '', lang = '', slug = '', notes = [], turn = 0, pick = null
  /* Les photos changées sur le site (30/11/2026), par leur nom de fichier : seen, ce que le site montre à la place de la photo
     du listing ; todo, celles qui prendront sa place dans le listing à la publication ; replaced, celles que le listing porte
     déjà (la clé replaced du data.json, pour ne pas les recopier à chaque publication) ; kept, les redressées qui restent au site. */
  var OWN = 'https://listing.signature-sc.com/', seen = {}, todo = {}, replaced = {}, kept = 0

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim() }
  function at(o, path) { return path.split('.').reduce(function (x, k) { return x == null ? undefined : x[k] }, o) }
  function put(o, path, v) {
    var ks = path.split('.'), end = ks.pop()
    ks.forEach(function (k, i) { if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1] || end) ? [] : {}; o = o[k] })
    o[end] = v
  }
  function box() { return document.getElementById('fiche-section') }
  /* Les photos du listing telles que le formulaire les tient en ce moment (sélection et ordre de la section Photos) */
  function imgs() { try { return (typeof formFields === 'function' ? formFields().images : []) || [] } catch (e) { return [] } }
  /* Une photo du SITE (« img/marina-sunset.webp », 03/12/2026) : un chapitre sur la vie à Puerto Aventuras montre les
     photos que le site a déjà, le listing n'en ayant aucune. Elle s'écrit par son chemin, traverse le formulaire telle
     quelle (fiche lue, fiche publiée) et ne se choisit pas ici : elle se remplace sur la page, en mode « Modifier ». */
  var SITE_PH = /^img\/[\w./-]+$/, SITE_AT = 'https://www.signature-sc.com/'
  function file(u) { if (SITE_PH.test(u)) return u; var m = typeof copiedPhotos !== 'undefined' && copiedPhotos.get(u); return String(m || u).split('/').pop() }
  function urlOf(name, list) { for (var i = 0; i < list.length; i++) if (list[i].split('/').pop() === name) return list[i]; return '' }
  /* La photo telle que le site la montre : celle qu'elle a mise à sa place en mode « Modifier », sinon celle du listing.
     Seulement pour une photo du dossier de CE bien : deux biens ont chacun leur « 4.jpg ». */
  function look(u) {
    /* Une photo qu'elle vient d'ajouter depuis l'ordinateur : son aperçu local, tant que Vercel ne la sert pas (generator.html) */
    if (SITE_PH.test(u)) return SITE_AT + u
    var mine = typeof addedPhotos !== 'undefined' && addedPhotos.get(u); if (mine) return mine
    return u && slug && String(u).indexOf(OWN + 'for-sale/' + slug + '/photos/') === 0 && seen[String(u).split('/').pop()] || u
  }
  /* Celles qui restent à écrire et que le listing publie encore (une photo retirée du listing ne se copie pas) */
  function pending() { var names = imgs().map(file); return Object.keys(todo).filter(function (n) { return names.indexOf(n) >= 0 }) }
  /* La section Photos du générateur redessine ses grilles avec look et dit ce qu'il en est (showSitePhotos, generator.html) */
  function sitePhotos(note) { if (typeof showSitePhotos === 'function') showSitePhotos(note) }

  /* ---------- La fiche du listing <-> le formulaire ---------- */
  function fromSite(s, list) {
    s = s || {}
    var u = function (n) { return !n ? '' : SITE_PH.test(n) ? n : urlOf(n, list) }, us = function (a) { return (a || []).map(u).filter(Boolean) }
    var alts = {}; Object.keys(s.alts || {}).forEach(function (n) { var x = u(n); if (x) alts[x] = s.alts[n] })
    return {
      tagline: s.tagline || '', name: s.name || '', renovated: s.renovated || '', hero: u(s.hero), walk: us(s.walk),
      keys: (s.keys || []).map(function (k) { return { n: k.n || '', u: k.u || '', t: k.t || '' } }),
      story: { label: (s.story || {}).label || '', lead: (s.story || {}).lead || '', text: (s.story || {}).text || '' },
      chapters: (s.chapters || []).map(function (c) { return { title: c.title || '', text: c.text || '', points: (c.points || []).join('\n'), photos: us(c.photos) } }),
      view: { photo: u((s.view || {}).photo), label: (s.view || {}).label || '', title: (s.view || {}).title || '' },
      aerial: { photo: u((s.aerial || {}).photo), cap: (s.aerial || {}).cap || '' },
      amenities: (s.amenities || []).slice(), alts: alts, hadAmenities: Array.isArray(s.amenities)
    }
  }
  /* Les équipements dans l'ordre du catalogue, zone par zone : le site les montre dans l'ordre du listing, et les montrait
     dans l'ordre où elle les avait cochés (30/11/2026). Un équipement ajouté à la main suit ceux de son groupe. */
  function inOrder(keys) {
    var rank = {}, grp = {}, n = 0
    ;(window.AMENITY_GROUPS || []).forEach(function (g, gi) { grp[g.key] = gi; g.items.forEach(function (it) { rank[it.k] = [gi, n++] }) })
    var at = function (k, i) { if (rank[k]) return rank[k]; var m = /^custom::([a-z]+)::/.exec(k); return [m && grp[m[1]] != null ? grp[m[1]] : grp.exterior, 1e6 + i] }
    return keys.map(function (k, i) { return { k: k, r: at(k, i) } }).sort(function (a, b) { return a.r[0] - b.r[0] || a.r[1] - b.r[1] }).map(function (x) { return x.k })
  }
  /* Ce qui part dans le listing : rien de vide, une photo seulement si elle est encore dans le listing, par son nom */
  function toSite(f, list) {
    if (!f) return null
    var o = {}, keep = function (u) { return u && (SITE_PH.test(u) || list.indexOf(u) >= 0) }, names = function (a) { return a.filter(keep).map(file) }
    var t = function (k, v) { v = norm(v); if (v) o[k] = v }
    t('name', f.name); t('tagline', f.tagline); t('renovated', f.renovated)
    if (keep(f.hero)) o.hero = file(f.hero)
    var keys = f.keys.filter(function (k) { return norm(k.n) }).map(function (k) { var x = { n: norm(k.n) }; if (norm(k.u)) x.u = norm(k.u); x.t = norm(k.t); return x })
    if (keys.length) o.keys = keys
    if (norm(f.story.lead) || norm(f.story.text)) {
      o.story = {}; ['label', 'lead', 'text'].forEach(function (k) { if (norm(f.story[k])) o.story[k] = norm(f.story[k]) })
    }
    var chaps = f.chapters.filter(function (c) { return norm(c.title) || norm(c.text) }).map(function (c) {
      var x = {}; if (norm(c.title)) x.title = norm(c.title); if (norm(c.text)) x.text = norm(c.text)
      var pts = String(c.points).split('\n').map(norm).filter(Boolean); if (pts.length) x.points = pts
      var ph = names(c.photos); if (ph.length) x.photos = ph
      return x
    })
    if (chaps.length) o.chapters = chaps
    /* Le titre de la vue et la légende de la photo aérienne RESTENT quand leur photo n'est plus dans le listing (26/12/2026,
       Casa Marina Avant : son album remplacé, « The pool,|*then the canal* » et sa légende étaient partis avec leur photo).
       Le site ne montre le bloc de la vue qu'avec une photo (js/fiche.js) : il le retrouve entier dès qu'elle en choisit une. */
    if (norm(f.view.title)) { o.view = {}; if (keep(f.view.photo)) o.view.photo = file(f.view.photo); if (norm(f.view.label)) o.view.label = norm(f.view.label); o.view.title = norm(f.view.title) }
    var walk = names(f.walk); if (walk.length) o.walk = walk
    if (keep(f.aerial.photo) || norm(f.aerial.cap)) { o.aerial = {}; if (keep(f.aerial.photo)) o.aerial.photo = file(f.aerial.photo); if (norm(f.aerial.cap)) o.aerial.cap = norm(f.aerial.cap) }
    if (f.amenities.length) o.amenities = inOrder(f.amenities)
    var alts = {}; list.forEach(function (u) { if (norm(f.alts[u])) alts[file(u)] = norm(f.alts[u]) })
    Object.keys(f.alts).forEach(function (u) { if (SITE_PH.test(u) && norm(f.alts[u])) alts[u] = norm(f.alts[u]) })
    if (Object.keys(alts).length) o.alts = alts
    /* Les photos changées sur le site que le listing porte déjà : nom de fichier → la photo du site qui y a été écrite */
    var done = {}; list.forEach(function (u) { var n = file(u); if (replaced[n]) done[n] = replaced[n] }); if (Object.keys(done).length) o.replaced = done
    /* Des légendes seules ne font pas une fiche : sans le reste, la carte du site ouvre le listing */
    return Object.keys(o).some(function (k) { return k !== 'alts' && k !== 'replaced' }) ? o : null
  }

  /* ---------- Les places de la fiche dont la photo n'est plus dans le listing ----------
   * 26/12/2026, Casa Marina Avant, ses mots : « J'ai voulu changer l'album photo […] j'ai cliqué Publier mais aucune photo
   * n'apparait dans la barre des 6 photos ». Ses 30 photos remplacées par 57 autres, toSite avait retiré de la fiche, sans
   * un mot, la photo d'ouverture, les douze photos des chapitres, la grande photo, la promenade et la photo aérienne.
   * lost() les nomme : la section le dit en tête, « Publier » le demande avant d'écrire (generator.html), et une fois
   * publiée la fiche ne les tient plus (saved). Une photo du site (« img/… ») n'est jamais perdue. */
  function gone(u, list) { return !!u && !SITE_PH.test(u) && list.indexOf(u) < 0 }
  function lost() {
    if (!ready || !st || lang !== 'en') return []
    var list = imgs(), out = [], n
    var count = function (a) { return a.filter(function (u) { return gone(u, list) }).length }
    var some = function (n, all) { return n === all ? (n > 1 ? 'ses ' + n + ' photos' : 'sa photo') : n + ' de ses ' + all + ' photos' }
    if (gone(st.hero, list)) out.push('la photo d’ouverture')
    st.chapters.forEach(function (c, i) { n = count(c.photos); if (n) out.push('le chapitre ' + (i + 1) + ' (' + some(n, c.photos.length) + ')') })
    if (gone(st.view.photo, list)) out.push('la grande photo de la vue')
    n = count(st.walk); if (n) out.push('la promenade (' + some(n, st.walk.length) + ')')
    if (gone(st.aerial.photo, list)) out.push('la photo aérienne, à côté des chiffres')
    return out
  }
  /* Ce que la fiche publiée ne porte plus sort du formulaire : ses cases se montrent vides, comme sur le site */
  function prune() {
    if (!st) return
    var list = imgs(), ok = function (u) { return !gone(u, list) }
    if (!ok(st.hero)) st.hero = ''
    st.chapters.forEach(function (c) { c.photos = c.photos.filter(ok) })
    if (!ok(st.view.photo)) st.view.photo = ''
    st.walk = st.walk.filter(ok)
    if (!ok(st.aerial.photo)) st.aerial.photo = ''
  }

  /* ---------- Équipements pré-cochés d'après le texte anglais, pour une fiche qui n'en a jamais eu ---------- */
  var GUESS = [
    ['furnished', /(?<!un)furnished/], ['unfurnished', /unfurnished/], ['tv', /\btv\b|television/],['equipped_kitchen', /equipped kitchen|chef'?s kitchen|gourmet kitchen|fitted kitchen/],
    ['ensuite_bathrooms', /en[- ]suite/], ['walk_in_shower', /rain shower|walk-in shower/], ['bathtub', /bath ?tub|soaking tub/],
    ['whirlpool_tub', /whirlpool/], ['walk_in_closet', /walk-in closet/], ['built_in_wardrobes', /built-in (wardrobe|closet)/],
    ['storage', /storage/], ['laundry_room', /laundry/], ['high_ceilings', /high ceiling/], ['double_height', /double[- ]height/],
    ['marble_floors', /marble/], ['home_office', /\boffice\b|\bstudy\b/], ['home_gym', /home gym|private gym/],
    ['smart_home', /smart home|home automation/], ['pet_friendly', /pet[- ]friendly/], ['steam_room', /steam room|sauna/],
    ['infinity_pool', /infinity pool/], ['jacuzzi', /jacuzzi|hot tub/], ['terrace', /terrace/], ['balcony', /balcon/],
    ['rooftop', /rooftop|roof terrace/], ['palapa', /palapa/], ['pergola', /pergola/], ['bbq_area', /\bbbq\b|barbecue|grill/],
    ['outdoor_kitchen', /outdoor kitchen|summer kitchen/], ['outdoor_shower', /outdoor shower/], ['fire_pit', /fire ?pit|outdoor fireplace/],
    ['ocean_view', /ocean view|sea view|views? (of|over) the (caribbean|ocean|sea)/], ['marina_view', /marina view|overlooking the marina|views? (of|over) the marina/],
    ['canal_view', /canal view|overlooking the canal|views? (of|over) the canal/], ['golf_view', /golf view|overlooking the golf|golf course frontage|facing the golf/],
    ['panoramic_view', /panoramic/], ['private_dock', /private dock|own dock|boat dock/], ['beach_access', /beach access|direct access to the beach|private beach|beachfront/],
    ['cenote_access', /private cenote/], ['garage', /garage/], ['covered_parking', /covered parking|underground/], ['parking', /parking/],
    ['air_conditioning', /central (a\/?c|air)/], ['mini_split', /mini[- ]?split/], ['elevator', /elevator/], ['cctv', /cctv|camera|closed circuit/],
    ['solar_panels', /solar/], ['backup_generator', /backup generator|power generator|generator powering/], ['water_softener', /softener/],
    ['water_purification', /purification|osmosis|water filter/], ['fiber_internet', /fiber/], ['concierge', /concierge/],
    ['gated_community', /gated/], ['security_24_7', /24\/7|24-hour|24 hour/], ['gym', /\bgym\b|fitness/], ['beach_club', /beach club/],
    ['tennis_court', /tennis/], ['padel_court', /padel/], ['golf_access', /golf/], ['marina_access', /marina/]
  ]
  function guess(d) {
    var t = [d.title, d.subtitle, d.description].concat(d.highlights || []).join(' \n ').toLowerCase()
    var out = GUESS.filter(function (g) { return g[1].test(t) }).map(function (g) { return g[0] })
    /* Une piscine dans un condo est celle de la résidence ; « private pool » dit le contraire */
    if (/\bpool\b/.test(t) && out.indexOf('infinity_pool') < 0) out.push(/private (swimming )?pool/.test(t) || !/condo|apartment|penthouse|residence of \d+|units/.test(t) ? 'private_pool' : 'shared_pool')
    return out
  }

  /* ---------- Les corrections faites sur le site (le mode « Modifier » de signature-sc.com) ---------- */
  function readEdits() {
    return new Promise(function (done) {
      var s = document.createElement('script'), t = null
      function end(ok) { clearTimeout(t); s.remove(); done(ok ? (window.SCS_EDITS || {}) : null) }
      t = setTimeout(function () { end(false) }, 6000)
      s.onload = function () { end(true) }; s.onerror = function () { end(false) }
      window.SCS_EDITS = undefined
      s.src = CONTENU + '&t=' + Date.now(); document.head.appendChild(s)
    })
  }

  /* ---------- Ouvrir ---------- */
  async function load(d) {
    var my = ++turn
    st = null; ready = false; baseline = ''; notes = []; lang = d.lang || ''; slug = d.slug || ''; busy = false; prev = null; say = ''
    seen = {}; todo = {}; replaced = {}; kept = 0; sitePhotos('')
    render()
    if (lang !== 'en' || !slug) return
    try {
      var r = await apiFetch('/api/github-page?slug=' + encodeURIComponent(slug) + '&lang=en&file=data')
      var got = await r.json().catch(function () { return {} })
      if (!r.ok || got.data === undefined) throw new Error(got.error || 'erreur ' + r.status)
      var data = got.data ? JSON.parse(got.data) : {}
      var raw = data.site || {}, list = d.images || []
      var edits = await readEdits()
      if (my !== turn) return
      replaced = Object.assign({}, raw.replaced || {})
      baseline = JSON.stringify(toSite(fromSite(raw, list), list))
      /* Une correction du site tient si le listing dit encore ce qu'il disait quand elle l'a faite */
      var mine = JSON.parse(JSON.stringify(raw)), hl = (data.highlights || d.highlights || []).slice(), n = 0, pre = 'f|' + slug + '|'
      var RAW = { site: raw, listing: { highlights: data.highlights || d.highlights || [] } }
      var editMode = typeof currentMode !== 'undefined' && currentMode === 'edit'
      Object.keys(edits || {}).forEach(function (k) {
        var e = edits[k]
        if (k.indexOf(pre) || !e || typeof e.v !== 'string' || !norm(e.v)) return
        var p = k.slice(pre.length)
        /* Ses équipements corrigés sur le site (30/11/2026) : v est sa liste, clés séparées par « | », et base la liste du
           listing quand elle l'a faite. Repris ici tant que le listing dit encore base ; ils s'écrivent dans le listing à la
           publication, dans l'ordre des zones. L'ordre et les pictogrammes qu'elle a choisis restent au site. */
        if (p === 'site.amenities') {
          if ((raw.amenities || []).join('|') !== e.base) return
          var ks = e.v.split('|').map(norm).filter(Boolean)
          if (ks.slice().sort().join('|') !== (raw.amenities || []).slice().sort().join('|')) { mine.amenities = ks; n++ }
          return
        }
        if (norm(at(RAW, p)) !== norm(e.base)) return
        if (/^site\./.test(p)) { put({ site: mine }, p, e.v); n++ }
        else if (editMode && /^listing\.highlights\.\d+$/.test(p)) { hl[Number(p.split('.')[2])] = e.v; n++ }
      })
      st = fromSite(mine, list)
      /* Ses photos changées sur le site (sa remarque du 30/11/2026 : « les photos que j'avais échangées directement sur le
         site web ne sont pas reprises dans le générateur »). Le mode « Modifier » range i|fiche|<bien>|<nom du fichier> =
         { src, x, y, z, base, r, pv, ph } (site-web, js/admin.js) : src est la photo qu'elle a mise à la place, ou sa copie
         redressée, base ce d'où la copie a été redressée. Elles se montrent ici à leur place, et à la publication src prend
         la place du fichier dans le listing, sous le même nom : le site garde son cadrage, et la brochure, la galerie du site
         et les listings des autres langues la montrent aussi. Sauf une photo redressée d'après CE fichier (base) : le site
         la redessine toujours depuis l'original, qui doit donc rester ; elle reste redressée au site seulement. */
      var ipre = 'i|fiche|' + slug + '|'
      Object.keys(edits || {}).forEach(function (k) {
        var e = edits[k], n = k.slice(ipre.length)
        if (k.indexOf(ipre) || !e || typeof e.src !== 'string' || !/^https:\/\//.test(e.src) || !urlOf(n, list)) return
        seen[n] = e.src
        if (replaced[n] === e.src) return
        if (e.base && e.base === urlOf(n, list)) kept++; else todo[n] = e.src
      })
      var nt = Object.keys(todo).length
      sitePhotos([
        nt ? (nt > 1 ? nt + ' photos changées sur le site s’affichent ici à leur place : à la publication, elles remplaceront celles du listing'
          : '1 photo changée sur le site s’affiche ici à sa place : à la publication, elle remplacera celle du listing')
          + ', donc aussi dans la brochure et dans la galerie du site.' : '',
        kept ? (kept > 1 ? kept + ' photos redressées sur le site s’affichent ici redressées, comme sur le site. Le listing et la brochure gardent leur original : le site les redresse toujours à partir de lui.'
          : '1 photo redressée sur le site s’affiche ici redressée, comme sur le site. Le listing et la brochure gardent son original : le site la redresse toujours à partir de lui.') : ''
      ].filter(Boolean).join(' '))
      if (!st.hadAmenities) { st.amenities = guess(d); if (st.amenities.length) notes.push('Équipements pré-cochés d’après le texte du listing : vérifie-les.') }
      if (n) {
        notes.push(n + (n > 1 ? ' corrections faites sur le site sont reprises' : ' correction faite sur le site est reprise') + ' dans cette page : '
          + (n > 1 ? 'elles s’écriront' : 'elle s’écrira') + ' dans le listing à la publication.')
        var field = document.getElementById('e-highlights')
        if (field && editMode) field.value = hl.filter(function (x) { return norm(x) }).join('\n')
      }
      if (edits === null) notes.push('Les corrections faites sur le site n’ont pas pu être lues : elles restent sur le site, rien ne les efface.')
      ready = true
    } catch (err) {
      if (my !== turn) return
      notes.push('La fiche du site n’a pas pu être lue (' + err.message + ') : elle ne sera pas modifiée à la publication.')
    }
    render()
  }

  /* ---------- Dessiner ---------- */
  var CSS = '#fiche-section .sf-sub{margin:26px 0 12px;font-size:.78rem;font-weight:700;color:var(--navy)}'
    + '#fiche-section .sf-help{font-size:.74rem;color:rgba(34,50,86,.5);line-height:1.5}'
    + '#fiche-section .sf-photos{display:flex;flex-wrap:wrap;align-items:center;gap:6px}'
    + '#fiche-section .sf-photos img{width:72px;height:54px;object-fit:cover;border-radius:6px}'
    + '#fiche-section .sf-photos img.sf-gone{opacity:.3;outline:2px solid #A8443A}'
    + '#fiche-section .sf-lost{margin-bottom:12px;padding:12px 14px;border-radius:10px;background:rgba(168,68,58,.1);color:#7d2f27;font-size:.8rem;line-height:1.5}'
    + '#fiche-section .sf-card{border:1.5px solid rgba(34,50,86,.1);border-radius:12px;padding:16px;margin-top:12px;display:flex;flex-direction:column;gap:12px}'
    + '#fiche-section .sf-head{display:flex;align-items:center;gap:6px;font-size:.78rem;font-weight:700}#fiche-section .sf-head b{flex:1}'
    + '#fiche-section .sf-key{display:grid;grid-template-columns:110px 90px 1fr 34px;gap:8px;margin-top:8px}'
    + '#fiche-section .sf-x{width:34px;height:34px;border-radius:8px;border:none;background:rgba(34,50,86,.06);color:var(--navy);cursor:pointer;font-size:.9rem}'
    + '#fiche-section .sf-x:hover{background:rgba(168,68,58,.12);color:#A8443A}'
    /* En colonnes, lues de haut en bas comme dans sa liste MLS (columns-3) : le catalogue y est rangé par zone, la cuisine,
       puis la buanderie, les salles de bain... (sa remarque du 30/11/2026 : rangée ligne par ligne, la liste se lisait mal) */
    + '#fiche-section .sf-amen{columns:3 190px;column-gap:14px;margin-top:6px}'
    + '#fiche-section .sf-amen label{display:flex;align-items:center;gap:8px;font-size:.8rem;cursor:pointer;break-inside:avoid;margin-bottom:6px}'
    + '#fiche-section .sf-amen input{accent-color:var(--navy)}'
    + '#fiche-section .sf-chip{display:inline-flex;align-items:center;gap:6px;margin:6px 6px 0 0;padding:5px 6px 5px 12px;border-radius:99px;background:rgba(97,189,204,.14);font-size:.78rem}'
    + '#fiche-section .sf-chip button{border:none;background:none;cursor:pointer;color:var(--navy);font-size:.9rem}'
    + '#fiche-section .sf-add{display:grid;grid-template-columns:200px 1fr auto;gap:8px;margin-top:10px}'
    + '#fiche-section .sf-alt{display:grid;grid-template-columns:72px 1fr;gap:10px;align-items:center;margin-top:8px}'
    + '#fiche-section .sf-alt img{width:72px;height:54px;object-fit:cover;border-radius:6px}'
    + '#fiche-section details summary{cursor:pointer;font-size:.78rem;font-weight:700}'
    + '#fiche-section .sf-claude{display:flex;flex-direction:column;gap:8px;margin:0 0 22px;padding:14px 16px;border-radius:12px;background:rgba(97,189,204,.1)}'
    + '#fiche-section .sf-claude-row{display:flex;flex-wrap:wrap;gap:8px}#fiche-section .sf-claude .info-box{margin:4px 0 0}'
    + '#fiche-section .sf-claude button[disabled]{opacity:.75;cursor:wait}'
    + '#fiche-section .sf-busy{opacity:.45;pointer-events:none}'
    + '.sf-modal{position:fixed;inset:0;z-index:300;background:rgba(15,22,40,.82);display:flex;align-items:center;justify-content:center;padding:16px}'
    + '.sf-modal-in{background:#fff;border-radius:16px;width:min(900px,100%);max-height:88vh;display:flex;flex-direction:column;padding:20px}'
    + '.sf-modal-in .sf-mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;overflow:auto;padding:2px;margin:14px 0}'
    + '.sf-modal-in .source-photo-item{cursor:pointer}'
    + '.sf-modal-foot{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}'
    + '@media (max-width:600px){#fiche-section .sf-key{grid-template-columns:1fr 1fr 34px}#fiche-section .sf-key input:nth-child(3){grid-column:1/3}#fiche-section .sf-add{grid-template-columns:1fr}}'
  function field(label, path, value, opts) {
    opts = opts || {}
    var input = opts.rows
      ? '<textarea class="field-textarea" rows="' + opts.rows + '" data-p="' + path + '" placeholder="' + esc(opts.ph || '') + '">' + esc(value) + '</textarea>'
      : '<input class="field-input" type="text" data-p="' + path + '" value="' + esc(value) + '" placeholder="' + esc(opts.ph || '') + '">'
    return '<div class="field-group"><label class="field-label">' + label + '</label>' + input + (opts.help ? '<span class="sf-help">' + opts.help + '</span>' : '') + '</div>'
  }
  function photos(path, list, max, label) {
    var chosen = (Array.isArray(list) ? list : [list]).filter(Boolean)
    return '<div class="field-group"><label class="field-label">' + label + '</label><div class="sf-photos">'
      + chosen.map(function (u) { return '<img src="' + esc(look(u)) + '" alt="" loading="lazy"' + (gone(u, imgs()) ? ' class="sf-gone" title="Cette photo n’est plus dans le listing"' : '') + '>' }).join('')
      + '<button type="button" class="btn-sm btn-outline" data-a="pick" data-path="' + path + '" data-max="' + max + '">' + (chosen.length ? 'Changer' : 'Choisir') + '</button></div></div>'
  }
  function render() {
    var el = box(); if (!el) return
    if (!document.getElementById('sf-css')) { var c = document.createElement('style'); c.id = 'sf-css'; c.textContent = CSS; document.head.appendChild(c) }
    var head = '<div class="edit-section-title">🌐 Fiche du site, en anglais</div>'
    if (lang && lang !== 'en') {
      el.innerHTML = head + '<div class="sf-help">La fiche du site signature-sc.com est en anglais : elle se remplit dans le listing EN de ce bien.</div>'
      return
    }
    var info = notes.map(function (t) { return '<div class="info-box" style="margin-bottom:12px">' + esc(t) + '</div>' }).join('')
    var miss = lost()
    if (miss.length) info = '<div class="sf-lost"><b>Des photos de cette fiche ne sont plus dans le listing</b> : ' + esc(miss.join(', '))
      + '. Choisis-en d’autres ci-dessous (elles sont entourées de rouge), sinon ces places resteront sans photo sur le site.</div>' + info
    if (!st) { el.innerHTML = head + (info || '<div class="sf-help">Lecture de la fiche…</div>'); return }
    var list = imgs()
    var h = head + '<div class="sf-help" style="margin-bottom:16px">Ce que le site signature-sc.com montre en plus du listing. Les mots s’y corrigent aussi, en mode « Modifier » : '
      + 'le dernier qui écrit gagne. Dans un titre, <b>*italique*</b> et <b>|</b> pour changer de ligne.</div>' + info
    var n = sentPhotos(list).length
    h += '<div class="sf-claude"><div class="sf-claude-row"><button type="button" class="btn-sm btn-teal" data-a="claude"' + (busy ? ' disabled' : '') + '>'
      + (busy ? 'Claude regarde ' + n + ' photos et écrit la fiche… une à deux minutes' : '✨ Préparer la fiche avec Claude') + '</button>'
      + (prev && !busy ? '<button type="button" class="btn-sm btn-outline" data-a="undo-claude">↩ Revenir à avant la proposition</button>' : '') + '</div>'
      + '<span class="sf-help">Il lit le texte du listing, regarde ses photos, écrit tous les blocs ci-dessous en anglais et choisit leurs photos. '
      + 'Rien ne part avant « Publier ».</span>' + (say ? '<div class="info-box">' + esc(say) + '</div>' : '') + '</div>'
    h += '<div' + (busy ? ' class="sf-busy"' : '') + '>'
    h += '<div style="display:flex;flex-direction:column;gap:14px">'
      + '<div class="edit-grid-2">' + field('Accroche, sous le nom', 'tagline', st.tagline, { ph: 'Vide : le sous-titre du listing' })
      + field('Nom sur le site', 'name', st.name, { ph: 'Vide : le premier mot droit, le reste en italique' }) + '</div>'
      + '<div class="edit-grid-2">' + field('Rénovée en', 'renovated', st.renovated, { ph: 'ex. 2022' }) + photos('hero', st.hero, 1, 'Photo d’ouverture') + '</div></div>'

    h += '<div class="sf-sub">Chiffres en plus des chambres, salles de bain et surfaces</div>'
      + st.keys.map(function (k, i) {
        return '<div class="sf-key"><input class="field-input" data-p="keys.' + i + '.n" value="' + esc(k.n) + '" placeholder="ex. 150">'
          + '<input class="field-input" data-p="keys.' + i + '.u" value="' + esc(k.u) + '" placeholder="Unité, ex. ft">'
          + '<input class="field-input" data-p="keys.' + i + '.t" value="' + esc(k.t) + '" placeholder="ex. Private dock on the canal">'
          + '<button type="button" class="sf-x" data-a="del-key" data-i="' + i + '" aria-label="Retirer ce chiffre">✕</button></div>'
      }).join('') + '<div style="margin-top:8px"><button type="button" class="btn-sm btn-navy-light" data-a="add-key">+ Ajouter un chiffre</button></div>'

    h += '<div class="sf-sub">L’histoire</div><div style="display:flex;flex-direction:column;gap:14px">'
      + field('Étiquette', 'story.label', st.story.label, { ph: 'Vide : The location' })
      + field('Grande phrase d’ouverture', 'story.lead', st.story.lead, { rows: 3 })
      + field('Texte', 'story.text', st.story.text, { rows: 3 }) + '</div>'

    h += '<div class="sf-sub">Chapitres</div><div class="sf-help">Les trois premiers encadrent la grande photo et la promenade, les suivants viennent après.</div>'
      + st.chapters.map(function (c, i) {
        return '<div class="sf-card"><div class="sf-head"><b>Chapitre ' + (i + 1) + '</b>'
          + (i ? '<button type="button" class="sf-x" data-a="up" data-i="' + i + '" aria-label="Monter">↑</button>' : '')
          + (i < st.chapters.length - 1 ? '<button type="button" class="sf-x" data-a="down" data-i="' + i + '" aria-label="Descendre">↓</button>' : '')
          + '<button type="button" class="sf-x" data-a="del-chap" data-i="' + i + '" aria-label="Retirer ce chapitre">✕</button></div>'
          + field('Titre', 'chapters.' + i + '.title', c.title, { ph: 'ex. Five suites,|*on two levels*' })
          + field('Texte', 'chapters.' + i + '.text', c.text, { rows: 3 })
          + field('Points, un par ligne', 'chapters.' + i + '.points', c.points, { rows: 4 })
          + photos('chapters.' + i + '.photos', c.photos, 4, 'Photos, 4 au plus (sans photo, le chapitre se lit en deux colonnes)') + '</div>'
      }).join('') + '<div style="margin-top:12px"><button type="button" class="btn-sm btn-navy-light" data-a="add-chap">+ Ajouter un chapitre</button></div>'

    h += '<div class="sf-sub">La grande photo</div><div class="edit-grid-3">' + photos('view.photo', st.view.photo, 1, 'Photo')
      + field('Étiquette', 'view.label', st.view.label, { ph: 'Vide : The view' }) + field('Titre', 'view.title', st.view.title, { ph: 'ex. The water,|*at the garden’s edge.*' }) + '</div>'
    h += '<div class="sf-sub">La promenade</div>' + photos('walk', st.walk, 6, 'Photos, 6 au plus (sans choix, les suivantes du listing)')
    h += '<div class="sf-sub">La photo aérienne, à côté des chiffres</div><div class="edit-grid-2">' + photos('aerial.photo', st.aerial.photo, 1, 'Photo')
      + field('Légende', 'aerial.cap', st.aerial.cap, { ph: 'Vide : le lieu du listing' }) + '</div>'

    h += '<div class="sf-sub">Équipements</div>'
    var known = {}
    ;(window.AMENITY_GROUPS || []).forEach(function (g) {
      h += '<div class="field-label" style="margin-top:12px">' + esc(g.fr) + '</div><div class="sf-amen">'
        + g.items.map(function (it) { known[it.k] = 1; return '<label><input type="checkbox" data-amen="' + it.k + '"' + (st.amenities.indexOf(it.k) >= 0 ? ' checked' : '') + '>' + esc(it.fr) + '</label>' }).join('') + '</div>'
    })
    var mine = st.amenities.filter(function (k) { return !known[k] })
    var gname = {}; (window.AMENITY_GROUPS || []).forEach(function (g) { gname[g.key] = g.fr })
    h += '<div class="field-label" style="margin-top:16px">Ajoutés par toi</div>'
      + '<div class="sf-help">Le site est en anglais : écris l’équipement en anglais (TV, et non Télévision). Les trois langues viendront avec la traduction du site.</div><div>'
      + (mine.length ? mine.map(function (k) {
        var m = /^custom::(?:([a-z]+)::)?(.+)$/.exec(k) || [], g = gname[m[1]] || gname.exterior
        return '<span class="sf-chip">' + esc(m[2] || k) + ' <small style="opacity:.6">' + esc(g || '') + '</small><button type="button" data-a="del-amen" data-k="' + esc(k) + '" aria-label="Retirer">✕</button></span>'
      }).join('') : '<span class="sf-help">Aucun pour l’instant.</span>') + '</div>'
      + '<div class="sf-add"><select class="field-input" data-n="group">' + (window.AMENITY_GROUPS || []).map(function (g) { return '<option value="' + g.key + '">' + esc(g.fr) + '</option>' }).join('') + '</select>'
      + '<input class="field-input" data-n="words" placeholder="En anglais, ex. SONOS audio, indoor and outdoor">'
      + '<button type="button" class="btn-sm btn-navy-light" data-a="add-amen">Ajouter</button></div>'

    h += '<div class="sf-sub">Légendes des photos</div><details><summary>Pour les lecteurs d’écran et Google, en anglais (' + list.filter(function (u) { return norm(st.alts[u]) }).length + ' / ' + list.length + ')</summary>'
      + list.map(function (u) { return '<div class="sf-alt"><img src="' + esc(look(u)) + '" alt="" loading="lazy"><input class="field-input" data-alt="' + esc(u) + '" value="' + esc(st.alts[u] || '') + '" placeholder="ex. The pool, facing the marina"></div>' }).join('') + '</details>'
    h += '</div>'
    el.innerHTML = h
  }

  /* ---------- Le formulaire écrit dans la fiche ---------- */
  document.addEventListener('input', function (e) {
    var t = e.target, el = box(); if (!st || !el || !el.contains(t)) return
    if (t.hasAttribute('data-p')) put(st, t.getAttribute('data-p'), t.value)
    else if (t.hasAttribute('data-alt')) st.alts[t.getAttribute('data-alt')] = t.value
  })
  document.addEventListener('change', function (e) {
    var t = e.target, el = box(); if (!st || !el || !el.contains(t) || !t.hasAttribute('data-amen')) return
    var k = t.getAttribute('data-amen'), i = st.amenities.indexOf(k)
    if (t.checked && i < 0) st.amenities.push(k); else if (!t.checked && i >= 0) st.amenities.splice(i, 1)
    /* Meublé et Non meublé ne se cochent pas ensemble (30/11/2026) */
    var other = { furnished: 'unfurnished', unfurnished: 'furnished' }[k], j = other ? st.amenities.indexOf(other) : -1
    if (t.checked && j >= 0) { st.amenities.splice(j, 1); var o = el.querySelector('input[data-amen="' + other + '"]'); if (o) o.checked = false }
  })
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'), el = box(); if (!st || !b || !el || !el.contains(b)) return
    var a = b.getAttribute('data-a'), i = Number(b.getAttribute('data-i'))
    if (busy) return
    if (a === 'claude') return prepare()
    if (a === 'undo-claude') { if (prev) st = prev; prev = null; say = 'La section est revenue à ce qui était écrit avant la proposition.' }
    else if (a === 'add-key') st.keys.push({ n: '', u: '', t: '' })
    else if (a === 'del-key') st.keys.splice(i, 1)
    else if (a === 'add-chap') st.chapters.push({ title: '', text: '', points: '', photos: [] })
    else if (a === 'del-chap') { if (!confirm('Retirer le chapitre ' + (i + 1) + ' ?')) return; st.chapters.splice(i, 1) }
    else if (a === 'up' || a === 'down') { var j = a === 'up' ? i - 1 : i + 1; st.chapters.splice(j, 0, st.chapters.splice(i, 1)[0]) }
    else if (a === 'del-amen') st.amenities.splice(st.amenities.indexOf(b.getAttribute('data-k')), 1)
    else if (a === 'add-amen') {
      var g = el.querySelector('[data-n=group]').value, w = norm(el.querySelector('[data-n=words]').value).replace(/\|/g, ' ')
      if (!w) return
      var k = 'custom::' + g + '::' + w; if (st.amenities.indexOf(k) < 0) st.amenities.push(k)
    }
    else if (a === 'pick') return choose(b.getAttribute('data-path'), Number(b.getAttribute('data-max')))
    render()
  })

  /* ---------- Choisir des photos parmi celles du listing, dans l'ordre des clics ---------- */
  function choose(path, max) {
    var list = imgs(), cur = at(st, path), sel = (Array.isArray(cur) ? cur : [cur]).filter(function (u) { return u && list.indexOf(u) >= 0 })
    var m = document.createElement('div'); m.className = 'sf-modal'
    function draw() {
      m.innerHTML = '<div class="sf-modal-in"><div class="sf-head"><b>' + (max > 1 ? 'Choisis jusqu’à ' + max + ' photos, dans l’ordre' : 'Choisis une photo') + '</b><span class="sf-help">' + sel.length + ' / ' + max + '</span></div>'
        + '<div class="sf-mgrid">' + list.map(function (u) {
          var n = sel.indexOf(u)
          return '<div class="source-photo-item' + (n >= 0 ? ' selected' : '') + '" data-u="' + esc(u) + '"><img src="' + esc(look(u)) + '" alt="" loading="lazy"><span class="photo-rank">' + (n + 1) + '</span><div class="check"></div></div>'
        }).join('') + '</div><div class="sf-modal-foot"><button type="button" class="btn-sm btn-navy-light" data-m="none">Aucune</button>'
        + '<button type="button" class="btn-sm btn-outline" data-m="cancel">Annuler</button><button type="button" class="btn-sm btn-teal" data-m="ok">Valider</button></div></div>'
    }
    m.addEventListener('click', function (e) {
      var it = e.target.closest('[data-u]'), act = e.target.getAttribute('data-m')
      if (it) {
        var u = it.getAttribute('data-u'), n = sel.indexOf(u)
        if (n >= 0) sel.splice(n, 1); else if (max === 1) sel = [u]; else if (sel.length < max) sel.push(u)
        var top = m.querySelector('.sf-mgrid').scrollTop; draw(); m.querySelector('.sf-mgrid').scrollTop = top; return
      }
      if (act === 'none') { sel = []; draw(); return }
      if (act === 'ok') { put(st, path, max === 1 ? (sel[0] || '') : sel.slice()); render() }
      if (act === 'ok' || act === 'cancel' || e.target === m) m.remove()
    })
    draw(); document.body.appendChild(m)
  }

  /* ---------- Préparer la fiche avec Claude (20/11/2026, son « excellente ! ») ----------
   * Claude lit le texte du listing, regarde ses photos et rend toute la section remplie, comme les dix fiches écrites le
   * 18/11/2026. Rien ne part avant « Publier », et « Revenir à avant la proposition » rend ce qui était écrit.
   * ⚠️ Les photos passent RÉDUITES par l'App (/_next/image, 640 px) : ses originaux vont jusqu'à 4 000 px, et au-delà de
   * 20 images l'API refuse toute photo de plus de 3 000 px. Celles d'un listing pas encore publié (le site de l'agence)
   * ne passent pas par l'App : 20 au plus, réparties sur le listing.
   * ⚠️ Claude désigne une photo par son NUMÉRO dans la demande, jamais par son nom : deux agences nomment pareil. */
  /* Claude Sonnet 5, le modèle du reste du générateur, photos à 640 px, réflexion moyenne : environ 0,10 USD par clic,
   * son « Oui » du 23/11/2026 (Opus 5.5 et 828 px coûtaient 0,20 à 0,35 USD, construits avant qu'elle ait lu le prix). */
  var MODEL = 'claude-sonnet-5', busy = false, prev = null, say = ''
  var SMALL = 'https://property.management.signature-sc.com/_next/image?w=640&q=75&url='
  var OURS = /^https:\/\/listing\.signature-sc\.com\/for-sale\//
  /* Les deux exemples et la consigne suivent la voix de Signature (le Skill « voix-de-signature », sa demande du
   * 30/11/2026 : « c'est le générateur qui crée les listings et fiches, alors le ton doit être ajusté »). Les exemples
   * d'avant, pris tels quels sur deux pages publiées, apprenaient à Claude ce que la voix écarte : « An exceptional
   * waterfront villa », « It stands where… », « Built in 2003 and masterfully renovated », « a panorama no other
   * property here can match ». Ils sont réécrits avec les seuls faits de ces deux listings.
   * La fiche ne montre PAS la description du listing (sa remarque : « La fiche n'a pas de grande description, seulement
   * des petites accompagnées de ses points ») : ses points forts y sont « Twelve reasons », ses chiffres un bloc à part. */
  /* Les deux exemples et la consigne suivent la voix de Signature (le Skill « voix-de-signature », sa demande du
   * 30/11/2026 : « c'est le générateur qui crée les listings et fiches, alors le ton doit être ajusté »). Les exemples
   * d'avant, pris tels quels sur deux pages publiées, apprenaient à Claude ce que la voix écarte : « An exceptional
   * waterfront villa », « It stands where… », « Built in 2003 and masterfully renovated », « a panorama no other
   * property here can match ». Ils sont réécrits avec les seuls faits de ces deux listings.
   * La fiche ne montre PAS la description du listing (sa remarque : « La fiche n'a pas de grande description ») : ses
   * points forts y sont « Twelve reasons », ses chiffres un bloc à part, l'année de construction dans ce bloc (« Built »).
   * Ses réponses sur l'avant / après de Villa Miloba, le même jour : un récit qui nomme le bien, « pas trop sophistiqué »,
   * plutôt que des points suivis de virgules ; et un dernier chapitre sur le style de vie (« Ici, il n'y a pas de Style
   * de vie »). Les points des chapitres, retirés ce jour-là, REVIENNENT : sa décision du 01/12/2026, « Fiche du site,
   * un court récit et des points », après avoir corrigé un à un ceux de Casa La Torre. Le premier exemple est cette
   * fiche telle qu'elle l'a corrigée (sans ses superlatifs ni l'année, qu'une autre fiche n'a pas à reprendre). */
  var EXAMPLES = JSON.stringify([
    { tagline: 'On a corner of the marina, with water on two sides.', renovated: '2022',
      keys: [{ n: '150', u: 'ft', t: 'Canal frontage, two private docks' }],
      story: { label: 'The location', lead: 'Past the white tower that marks the entrance, the house opens up where the Caribbean slips into the calm of the canals: preserved mangrove on one side, the lights of the marina at dusk on the other.',
        text: 'Casa La Torre brings together coastal charm and contemporary comfort.' },
      chapters: [{ title: 'On the water', text: 'Step down from the pool to your own docks: the canal leads out to the sea.',
        points: ['150 ft of canal frontage, with two private docks of 65 ft and 42 ft', "A 381 sq ft heated pool at the water's edge, with a waterfall and a sun terrace for relaxed afternoons", 'A 452 sq ft palapa with a summer kitchen and lounge, for long dinners above the canal', 'A garage that opens onto the canal, for two jet skis, paddleboards and gear'] },
        { title: 'Made to be|*easy to own*', text: 'Yours to live in, or to rent while you are away.',
        points: ['A 3,035 sq ft rooftop with a partial ocean view', "36 solar panels (16.38 kWp) that cover the home's electricity", 'Filtered, softened water throughout', 'A 1,345 sq ft double garage, and two private parking spaces'] },
        { title: 'A home,|*or an asset*', text: 'Casa La Torre can be a home for every day or an investment held for years. On the marina of Puerto Aventuras, it brings together the pleasure of the sea and the security of a lasting investment.', points: [] }],
      view: { label: 'The view', title: '270°|*of water*' }, aerial: { cap: 'On the marina of Puerto Aventuras' },
      alts: ['The lounge on the dock', 'A master suite facing the canal'] },
    { tagline: 'A private garden that opens onto the greens of Puerto Aventuras.',
      keys: [{ n: '30', t: 'Solar panels' }],
      chapters: [{ title: 'The heart,|*outdoors*', text: 'Life in this house happens outside, and it is easy to welcome family and friends.',
        points: ['A private pool', 'A grill area built for the house', 'A two-car garage, with room for three more cars'] }],
      view: { label: 'The view', title: 'Inside and out,|*as one*' }, alts: ['The pool and the pergola, facing the greens'] }
  ], null, 1)
  var SYSTEM = [
    'You write the website page of a property for sale, for Signature Real Estate in Puerto Aventuras, Riviera Maya, Mexico. The page shows the figures of the listing in a block of their own (price, bedrooms, bathrooms, living area, lot, the year it was built), its highlights as the reasons to choose it, its amenities and its photos. It does NOT show the listing description: the page has no long text, only the short texts you write, each chapter with its points. The website is in American English.',
    '',
    'Facts come only from the listing text and from what the photos clearly show. Never invent a figure, a year, a size, a material, a brand, a view or an amenity. When the listing gives little for a block, keep the block short rather than fill it.',
    '',
    'Style: the Signature voice below. Each text is a short story in flowing, linked sentences, simple rather than elaborate, never a list of features in short sentences or strung with commas. Name the property where it gives the sentence its value. No exclamation marks. Each idea is said once on the page, in its best place, and no text repeats a figure that the figures block or the keys already give (the year it was built included). Never use the em dash character (U+2014) nor a spaced en dash: use a comma or a colon instead. In titles and in the name, *words* between asterisks are set in italics and | starts a new line, for instance "Five suites,|*on two levels*".',
    '',
    'The photos are numbered in the request: refer to a photo only by its number. Use each photo at most once across hero, chapters, view, walk and aerial.',
    '',
    'Fields:',
    '- name: the property\'s own name, the part after the first word in italics, like "Casa *La Torre*" or "Quinta Luna|*Penthouse*". Empty when the listing gives the property no proper name.',
    '- tagline: one sentence under the name that makes the visitor want to come: what one sees or does there, and nowhere else. No prestige adjective.',
    '- renovated: the year of the last renovation, only if the listing states it, else empty.',
    '- hero: the opening photo, the most striking image of the property as a whole.',
    '- keys: at most 3 figures stated in the listing that bedrooms, bathrooms, living area and lot do not already give (a dock length, solar panels, parking spaces, AC units). n is the number only, u an optional unit, t the label. An empty list when there is none.',
    '- story: label (usually "The location"), lead (one or two sentences on the immediate setting, opening on what one sees or does there; never opening on "It stands", "Built in", "Set in", "Located" or "Nestled"; the life around belongs to the last chapter), text (one or two sentences that name the property and say what it is, like "Casa La Torre joins the charm of the coast to the comfort of a contemporary home."; no year, no size).',
    '- chapters: three chapters on the property, a fourth only when the listing has enough distinct matter, then a last chapter on the lifestyle. Each one: a short title, a short story of one or two sentences, then 3 to 5 points that give its concrete features (the bedrooms, the finishes, the equipment: short phrases without a final period, never repeating the story), and up to 4 photos that show what it tells (none when no photo fits). "Investment opportunity" only when the listing says why it truly is one (rental income, a price below the market, a pre-sale price); never "Premium features" nor a price cut, which the struck-through price already shows.',
    '- the last chapter, the lifestyle: life around the property in Puerto Aventuras, starting from where this property is and what the listing says (the marina, the beach, the nine-hole golf course, the restaurants, the gated community), and its value as an investment when the listing says why. Its story may run to three sentences, and it takes points only when the listing gives concrete ones (else an empty list). A short title like "A home,|*or an asset*" or "Life on|*the marina*". A photo only if one shows the surroundings.',
    '- view: one wide photo of the view, the pool, the garden or the water, a label (usually "The view") and a short title.',
    '- walk: up to 6 photos of other rooms and spaces, in a natural visiting order.',
    '- aerial: a photo taken from a drone or from above, only if there is one (else ""), and a short caption of where the property stands, like "On the marina of Puerto Aventuras".',
    '- amenities: the keys of the catalogue below that the listing text or the photos show. For an important feature missing from the catalogue: "custom::<group>::<English words>", group being interior, exterior, services or community.',
    '- alts: one caption for every photo, factual, a few words, no final period, like "The pool, facing the marina".',
    '',
    'Two pages, for the tone and the format (their photos left out):',
    EXAMPLES,
    '',
    'Answer with the JSON object only.'
  ].join('\n') + (typeof VOIX_SIGNATURE === 'string' ? '\n\n' + VOIX_SIGNATURE : '')

  function catalogue() {
    return '\n\nAmenity catalogue, key (label):\n' + (window.AMENITY_GROUPS || []).map(function (g) {
      return g.key + ': ' + g.items.map(function (it) { return it.k + ' (' + it.en + ')' }).join(', ')
    }).join('\n')
  }
  function sentPhotos(list) {
    if (list.every(function (u) { return OURS.test(u) })) return list.slice(0, 100)
    var out = [], step = Math.max(1, (list.length - 1) / 19)
    for (var i = 0; i < Math.min(20, list.length); i++) { var u = list[Math.round(i * step)]; if (out.indexOf(u) < 0) out.push(u) }
    return out
  }
  function listingText(d) {
    var line = function (k, v) { return norm(v) ? k + ': ' + norm(v) + '\n' : '' }
    return 'THE LISTING, the only source of facts\n\n' + line('Title', d.title) + line('Subtitle', d.subtitle) + line('Location', d.location)
      + line('Bedrooms', d.beds) + line('Bathrooms', d.baths) + line('Year built', d.year) + line('Living area', d.construction) + line('Lot', d.lot)
      + '\nDescription:\n' + (d.description || '') + '\n\nHighlights:\n' + (d.highlights || []).map(function (h) { return '- ' + h }).join('\n')
  }
  function schema(n) {
    var ids = []; for (var i = 1; i <= n; i++) ids.push(String(i))
    var S = { type: 'string' }, id = { type: 'string', enum: ids }, idOrNone = { type: 'string', enum: [''].concat(ids) }
    var obj = function (p) { return { type: 'object', additionalProperties: false, required: Object.keys(p), properties: p } }
    var arr = function (it) { return { type: 'array', items: it } }
    return obj({
      name: S, tagline: S, renovated: S, hero: id, keys: arr(obj({ n: S, u: S, t: S })),
      story: obj({ label: S, lead: S, text: S }),
      chapters: arr(obj({ title: S, text: S, points: arr(S), photos: arr(id) })),
      view: obj({ photo: idOrNone, label: S, title: S }), walk: arr(id), aerial: obj({ photo: idOrNone, cap: S }),
      amenities: arr(S), alts: arr(obj({ photo: id, alt: S }))
    })
  }
  /* La réponse de Claude -> la section. Ce qui ne tient pas (une photo inconnue, une clé hors catalogue) tombe sans bruit */
  function fromClaude(j, sent, old) {
    var u = function (id) { return sent[Number(id) - 1] || '' }
    var us = function (a, max) { var out = []; (a || []).forEach(function (id) { var x = u(id); if (x && out.indexOf(x) < 0 && out.length < max) out.push(x) }); return out }
    var c = function (s) { return norm(String(s == null ? '' : s).replace(/\s*\u2014\s*/g, ', ').replace(/ \u2013 /g, ', ')) }
    var known = {}; (window.AMENITY_GROUPS || []).forEach(function (g) { g.items.forEach(function (it) { known[it.k] = 1 }) })
    var amen = []; (j.amenities || []).forEach(function (k) { k = norm(k); if ((known[k] || /^custom::(interior|exterior|services|community)::\S/.test(k)) && amen.indexOf(k) < 0) amen.push(k) })
    var alts = Object.assign({}, old.alts); (j.alts || []).forEach(function (a) { var x = u(a && a.photo); if (x && c(a.alt)) alts[x] = c(a.alt) })
    var sv = j.story || {}, vw = j.view || {}, ae = j.aerial || {}
    return {
      name: c(j.name), tagline: c(j.tagline), renovated: (/\b(19|20)\d\d\b/.exec(String(j.renovated || '')) || [''])[0], hero: u(j.hero), walk: us(j.walk, 6),
      keys: (j.keys || []).filter(function (k) { return k && c(k.n) }).slice(0, 3).map(function (k) { return { n: c(k.n), u: c(k.u), t: c(k.t) } }),
      story: { label: c(sv.label), lead: c(sv.lead), text: c(sv.text) },
      chapters: (j.chapters || []).slice(0, 5).map(function (ch) {
        return { title: c(ch.title), text: c(ch.text), points: (ch.points || []).map(c).filter(Boolean).join('\n'), photos: us(ch.photos, 4) }
      }),
      view: { photo: u(vw.photo), label: c(vw.label), title: c(vw.title) }, aerial: { photo: u(ae.photo), cap: c(ae.cap) },
      amenities: amen, alts: alts, hadAmenities: true
    }
  }
  function parse(text) {
    try { return JSON.parse(text) } catch (e) { }
    var a = text.indexOf('{'), b = text.lastIndexOf('}')
    try { return a >= 0 && b > a ? JSON.parse(text.slice(a, b + 1)) : null } catch (e) { return null }
  }
  async function ask(body) {
    var r = await apiFetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { ok: r.ok, status: r.status, d: await r.json().catch(function () { return {} }) }
  }
  async function prepare() {
    var list = imgs()
    if (!list.length) { say = 'Le listing n’a encore aucune photo : choisis-les dans la section Photos, puis relance.'; render(); return }
    if (toSite(st, list) && !confirm('La section a déjà du contenu. La remplacer par la proposition de Claude ?\n\nRien ne part avant « Publier », et « Revenir à avant la proposition » rend ce qui est écrit maintenant.')) return
    var my = turn, d = typeof formFields === 'function' ? formFields() : {}, sent = sentPhotos(list), content = []
    sent.forEach(function (x, i) {
      content.push({ type: 'text', text: 'Photo ' + (i + 1) })
      content.push({ type: 'image', source: { type: 'url', url: OURS.test(x) ? SMALL + encodeURIComponent(x) : x } })
    })
    content.push({ type: 'text', text: listingText(d) })
    var base = { model: MODEL, max_tokens: 16000, noFetch: true, system: SYSTEM + catalogue(), messages: [{ role: 'user', content: content }] }
    busy = true; say = ''; render()
    try {
      var res = await ask(Object.assign({ output_config: { format: { type: 'json_schema', schema: schema(sent.length) }, effort: 'medium' } }, base))
      /* Une option que l'API refuserait (la forme de la réponse, le repli) ne doit pas priver de la proposition */
      if (res.status === 400) res = await ask(base)
      if (my !== turn) return
      if (!res.ok) {
        var e = res.d.error
        throw new Error(res.status === 504 ? 'le serveur a mis trop de temps à répondre, relance dans un moment.' : ((e && (e.message || e)) || 'erreur ' + res.status) + '.')
      }
      var m = res.d
      if (m.stop_reason === 'refusal') throw new Error('Claude a refusé d’écrire cette fiche.')
      if (m.stop_reason === 'max_tokens') throw new Error('la réponse de Claude a été coupée avant la fin, relance.')
      var j = parse((m.content || []).filter(function (b) { return b.type === 'text' }).map(function (b) { return b.text }).join(''))
      if (!j || typeof j !== 'object') throw new Error('la réponse de Claude ne contient pas de fiche lisible, relance.')
      prev = JSON.parse(JSON.stringify(st))
      st = fromClaude(j, sent, st)
      say = 'Proposition de Claude, d’après le texte du listing et ' + sent.length + ' photos : relis chaque bloc, corrige ce qu’il faut, puis « Publier ».'
        + (sent.length < list.length ? ' Il a regardé ' + sent.length + ' photos sur ' + list.length + ' : publie d’abord le listing, rouvre-le avec « Modifier mon listing » et relance pour qu’il les voie toutes.' : '')
    } catch (err) {
      if (my !== turn) return
      say = 'La fiche n’a pas pu être préparée : ' + err.message + ' Rien n’a changé dans la section.'
    }
    busy = false; render()
  }

  /* ---------- À la publication : ses photos changées sur le site prennent leur place dans le listing ----------
   * Appelée par publishToGitHub avant tout le reste. Les photos du site sont copiées chez GitHub par le serveur (copy-photos,
   * « fetch »), puis rangées en un seul commit sous le nom de fichier qu'elles remplacent. Une copie qui échoue arrête tout :
   * rien n'est publié, et le nouvel essai reprend. Écrites, elles passent dans replaced, que le data.json garde. */
  async function writePhotos() {
    if (!ready || lang !== 'en') return 0
    var go = pending(); if (!go.length) return 0
    setPublishBar('loading', 'Copie des photos changées sur le site : ' + go.length + '…')
    var sha = {}, why = ''
    for (var i = 0; i < go.length; i += 5) {
      /* Pas plus de 75 dépôts par minute chez GitHub, comme copyPhotos du générateur */
      if (i) await new Promise(function (r) { setTimeout(r, 4000) })
      var part = go.slice(i, i + 5)
      var res = await copyPhotosApi({ action: 'fetch', urls: part.map(function (n) { return todo[n] }) })
      ;(res.results || []).forEach(function (r, j) { if (r && r.sha) sha[part[j]] = r.sha; else why = why || (r && r.error) || 'pas de réponse' })
    }
    var miss = go.filter(function (n) { return !sha[n] })
    if (miss.length) throw new Error('Les photos changées sur le site n’ont pas pu être copiées (' + miss.join(', ') + ' : ' + why + '). Rien n’est publié : clique à nouveau sur Publier.')
    setPublishBar('loading', 'Les photos du site prennent leur place dans le listing…')
    await commitPhotos(slug, go.map(function (n) { return { name: decodeURIComponent(n), sha: sha[n] } }))
    go.forEach(function (n) { replaced[n] = todo[n]; delete todo[n] })
    return go.length
  }

  window.Fiche = {
    load: function (d) { return load(d).catch(function () {}) },
    /* null : la fiche n'a pas été lue, on n'y touche pas ; { site: null } : plus rien à dire, la clé s'enlève */
    read: function () { return ready && lang === 'en' ? { site: toSite(st, imgs()) } : null },
    /* Une photo changée sur le site et pas encore écrite est un changement : Publier l'écrit, même sans autre retouche */
    changed: function () { return ready && lang === 'en' && (JSON.stringify(toSite(st, imgs())) !== baseline || pending().length > 0) },
    saved: function () { if (ready) { prune(); baseline = JSON.stringify(toSite(st, imgs())); render() } },
    /* Les places dont la photo n'est plus dans le listing : « Publier » le demande avant d'écrire */
    lost: lost,
    writePhotos: writePhotos,
    look: look,
    render: render
  }
})()
