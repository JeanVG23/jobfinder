/**********************************************************************
 *  Filtre + tri universel                                            *
 *  - pages utilisateur : offres                                      *
 *  - pages recruteur  : candidats / orga / etc.                      *
 *********************************************************************/
document.addEventListener('DOMContentLoaded', () => {
  /* ---------- Sélection commune (présents sur TOUTES les pages) --- */
  const input   = document.querySelector('#searchUser, #searchCandidat');
  const select  = document.querySelector('#sortUsers, #sortCandidats');
  const toggle  = document.getElementById('toggleValidated');   // pages admin/recruteur
  const zone    = document.querySelector('.items-container');
  const radios  = document.querySelectorAll('input[name="filterStatus"]');

  if (!input || !select || !zone) return;   // page sans liste : on sort

  /* ---------- Sélection spécifique page OFFRES (filtres latéraux) - */
  const fJobType = document.getElementById('filter-jobtype');   // select
  const fSalary  = document.getElementById('filter-salary');    // number
  const fHours   = document.getElementById('filter-hours');     // number
  const btnApply = document.querySelector('.btn-apply-filters'); // bouton

  /* ---------- Fonctions utilitaires ------------------------------- */
  function currentStatusFilter () {
    const r = [...radios].find(el => el.checked);
    return r ? r.value : 'all';   // all | accepte | refuse
  }

  /* ---------------------- FILTRAGE + TRI -------------------------- */
  function refresh() {
    const kw        = input.value.trim().toLowerCase();
    const statusFL  = currentStatusFilter();

    /* filtres latéraux (peuvent être absents sur d'autres pages) */
    const jobWanted   = fJobType ? fJobType.value : '';
    const minSalary   = fSalary  ? Number(fSalary.value) || 0  : 0;
    const minHours    = fHours   ? Number(fHours.value)  || 0  : 0;

    zone.querySelectorAll('.item').forEach(it => {
      /* ---- filtre texte (nom + mail + orga) ---- */
      const blob = [
        it.dataset.nom,
        it.dataset.mail   || '',
        it.dataset.orga   || ''
      ].join(' ').toLowerCase();
      const passTxt = blob.includes(kw);

      /* ---- filtre radio statut (admin orga) ---- */
      let passStat = true;
      if (statusFL !== 'all') passStat = it.dataset.status === statusFL;

      /* ---- toggle expiré / validé (cas recruteur/admin) ---- */
      let passToggle = true;
      if (toggle && !toggle.checked) {
        const expired = it.dataset.expire === 'true';
        const stat    = it.dataset.status;
        if (expired) passToggle = false;
        if (stat && stat !== 'en_attente_de_validation') passToggle = false;
      }

      /* ---- filtres latéraux spécifique OFFRES ---- */
      let passJob = true, passSal = true, passRyt = true;
      if (fJobType)  passJob = !jobWanted || it.dataset.jobtype === jobWanted;
      if (fSalary)   passSal = Number(it.dataset.salaire) >= minSalary;
      if (fHours)    passRyt = Number(it.dataset.rythme)  >= minHours;

      /* ---- décision finale ---- */
      it.style.display =
        (passTxt && passStat && passToggle && passJob && passSal && passRyt)
        ? '' : 'none';
    });

    applySort();   // garde la liste triée après filtrage
  }

  /* ---------------------- TRI -------------------------- */
  function applySort() {
    const mode = select.value;
    const cmp = {
      nomAsc   : (a, b) => a.dataset.nom .localeCompare(b.dataset.nom ),
      nomDesc  : (a, b) => b.dataset.nom .localeCompare(a.dataset.nom ),
      OrgaAsc  : (a, b) => a.dataset.orga.localeCompare(b.dataset.orga),
      OrgaDesc : (a, b) => b.dataset.orga.localeCompare(a.dataset.orga)
    }[mode] || (() => 0);

    const visibles = Array.from(zone.children)
      .filter(el => el.style.display !== 'none')
      .sort(cmp);

    visibles.forEach(el => zone.appendChild(el));
  }

  /* ---------------------- ÉVÈNEMENTS -------------------- */
  ['input', 'change'].forEach(ev => input.addEventListener(ev, refresh));
  select.addEventListener('change', applySort);
  if (toggle) toggle.addEventListener('change', refresh);
  radios.forEach(r => r.addEventListener('change', refresh));

  if (btnApply) btnApply.addEventListener('click', refresh); // clic bouton filtres

  /* ---- premier rendu ---- */
  refresh();
});
