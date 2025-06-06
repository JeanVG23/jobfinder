document.addEventListener('DOMContentLoaded', () => {
  /* ---------- Sélection commune (présents sur TOUTES les pages) --- */
  const input   = document.querySelector('#searchUser, #searchCandidat');
  const select  = document.querySelector('#sortUsers, #sortCandidats');
  const toggle  = document.getElementById('toggleValidated');   // pages orga / adminRecruteurs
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
    return r ? r.value : 'all';   // all | accepte | refuse (pour pages candidats)
  }

  /* ---------------------- FILTRAGE + TRI -------------------------- */
  function refresh() {
    const kw        = input.value.trim().toLowerCase();
    const statusFL  = currentStatusFilter();

    zone.querySelectorAll('.item').forEach(it => {
      /* ---- filtre texte (nom + mail + orga) ---- */
      const blob = [
        it.dataset.nom,
        it.dataset.mail   || '',
        it.dataset.orga   || ''
      ].join(' ').toLowerCase();
      const passTxt = blob.includes(kw);

      /* ---- filtre radio statut (candidats) ---- */
      let passStat = true;
      if (statusFL !== 'all') {
        passStat = (it.dataset.status === statusFL);
      }

      /* ---- toggle “validés/non validés” (orga + adminRecruteurs) ---- */
      let passToggle = true;
      if (toggle) {
        const status = it.dataset.status;       // e.g. “en_attente_de_validation”, “validé”, “non_validée” ou pour recruteur “validé”/“refusé”
        const expired = it.dataset.expire === 'true';

        if (!toggle.checked) {
          // 1) Si l'item a data-status correspondant à orga/adminRecruteurs
          if (status) {
            passToggle = (status === 'en_attente_de_validation');
          }
          // 2) Si l'item a data-expire (page offres ou recruteurs qui utilisent expire)
          if (expired) {
            passToggle = false;
          }
          // 3) Si l'item a data-status = autre statut non mélangé (ex. “validé”) sur offre/recruteur, on masque aussi
          if (status && status !== 'en_attente_de_validation') {
            passToggle = false;
          }
        }
      }

      /* ---- filtres latéraux spécifique OFFRES ---- */
      let passJob = true, passSal = true, passRyt = true;
      if (fJobType)  passJob = !fJobType.value || it.dataset.jobtype === fJobType.value;
      if (fSalary)   passSal = Number(it.dataset.salaire) >= (Number(fSalary.value) || 0);
      if (fHours)    passRyt = Number(it.dataset.rythme)  >= (Number(fHours.value)  || 0);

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
      nomAsc   : (a, b) => a.dataset.nom   .localeCompare(b.dataset.nom),
      nomDesc  : (a, b) => b.dataset.nom   .localeCompare(a.dataset.nom),
      orgaAsc  : (a, b) => a.dataset.orga  .localeCompare(b.dataset.orga),
      orgaDesc : (a, b) => b.dataset.orga  .localeCompare(a.dataset.orga),
      roleAsc  : (a, b) => a.dataset.role  .localeCompare(b.dataset.role),
      roleDesc : (a, b) => b.dataset.role  .localeCompare(a.dataset.role)
    }[mode] || (() => 0);

    const visibles = Array.from(zone.children)
      .filter(el => el.style.display !== 'none')
      .sort(cmp);

    visibles.forEach(el => zone.appendChild(el));
  }

  ['input', 'change'].forEach(ev => input.addEventListener(ev, refresh));
  select.addEventListener('change', applySort);
  if (toggle) toggle.addEventListener('change', refresh);
  radios.forEach(r => r.addEventListener('change', refresh));
  if (btnApply) btnApply.addEventListener('click', refresh);

  refresh();
});
