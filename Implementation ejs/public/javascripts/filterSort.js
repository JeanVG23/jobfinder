document.addEventListener('DOMContentLoaded', () => {

  /* ==== Sélection dynamique (présents sur la plupart des pages) ==== */
  const input  = document.querySelector('#searchUser, #searchCandidat');
  const select = document.querySelector('#sortUsers , #sortCandidats');
  const toggle = document.getElementById('toggleValidated');
  const zone   = document.querySelector('.items-container');
  const radios  = document.querySelectorAll('input[name="filterStatus"]');

  if (!input || !select || !zone) return; 
  
    function currentStatusFilter () {
    const r = [...radios].find(el => el.checked);
    return r ? r.value : 'all';            // all | accepte | refuse
    }
  /* ==== Fonction centrale : filtre + tri ==== */
  function refresh() {
    const q = input.value.trim().toLowerCase();
    const statusFL = currentStatusFilter();

    zone.querySelectorAll('.item').forEach(it => {
      /* -------- Filtre texte (toujours appliqué) -------- */
      const txt = [
        it.dataset.nom,
        it.dataset.mail  || '',
        it.dataset.orga  || ''
      ].join(' ').toLowerCase();
      const passTxt = txt.includes(q);

      let passStat = true;
      if (statusFL !== 'all') {
        passStat = it.dataset.status === statusFL;
      }

      /* -------- Logique du toggle (peut gérer deux cas) -------- */
      let passToggle = true;   // valeur par défaut

      if (toggle) {
        /* 1) Cas « offre expirée » (pages recruteur) */
        const expired = it.dataset.expire === 'true';

        /* 2) Cas « organisation validée/refusée » (page adminOrga) */
        const status  = it.dataset.status;       // en_attente | valide | refuse

        if (!toggle.checked) {
          if (expired)        passToggle = false;
          if (status && status !== 'en_attente_de_validation') passToggle = false;
        }
      }

      /* -------- Affichage ou masquage -------- */
      it.style.display = (passTxt && passToggle && passStat) ? '' : 'none';
    });

    /* -------- Tri des éléments visibles -------- */
    const sorted = Array.from(zone.children)
      .filter(el => el.style.display !== 'none')
      .sort((a, b) => {
        switch (select.value) {
          case 'nomAsc' : return a.dataset.nom .localeCompare(b.dataset.nom );
          case 'nomDesc': return b.dataset.nom .localeCompare(a.dataset.nom );
          case 'orgaAsc': return a.dataset.orga.localeCompare(b.dataset.orga);
          case 'orgaDesc':return b.dataset.orga.localeCompare(a.dataset.orga);
          case 'dateCreation':
          default:
            /* Si les items possèdent data-date (page offres), on l’utilise,
               sinon on laisse l’ordre actuel. */
            return (b.dataset.date && a.dataset.date)
              ? new Date(b.dataset.date) - new Date(a.dataset.date)
              : 0;
        }
      });
    sorted.forEach(el => zone.appendChild(el));
  }

  /* ==== Écouteurs ==== */
  ['input', 'change'].forEach(ev => input .addEventListener(ev, refresh));
  select.addEventListener('change', refresh);
  if (toggle) toggle.addEventListener('change', refresh);

  radios.forEach(r => r.addEventListener('change', refresh));

  /* ==== Premier rendu ==== */
  refresh();
});
