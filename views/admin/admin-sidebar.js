(function () {
    const nav = document.querySelector('.sidebar-nav');
    if (!nav) return;

    const current = (window.location.pathname.split('/').pop() || '').toLowerCase();

    const items = [
        { href: 'admin.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', label: 'Accueil' },
        { href: 'gestionUtilisateur.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>', label: 'Utilisateur' },
        { href: 'gestionsEtablissement.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>', label: 'Etablissement' },
        { href: 'gestionEmploi.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>', label: 'Emploi du temps' },
        { href: 'progresions.html', icon: '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>', label: 'Progression' },
         
    ];

    const activeAliases = {
        'admin.html': ['admin.html'],
        'gestionutilisateur.html': ['gestionutilisateur.html', 'student.html', 'prof.html', 'administrateur.html'],
        'gestionsetablissement.html': ['gestionsetablissement.html', 'group.html', 'matiere.html', 'periode.html', 'semaine.html', 'salle.html'],
        'gestionemploi.html': ['gestionemploi.html', 'seance.html', 'ajouter_seance.html', 'emploi_professeur.html', 'emploi.html'],
        'progresions.html': ['progresions.html'],
        'evaluation.html': ['evaluation.html', 'evaluermatiere.html']
    };

    function isActive(itemHref) {
        const key = itemHref.toLowerCase().split('/').pop();
        const aliases = activeAliases[key] || [key];
        return aliases.includes(current);
    }

    nav.innerHTML = items.map((it) => {
        const active = isActive(it.href) ? ' active' : '';
        return `<a href="${it.href}" class="nav-item${active}"><span class="icon">${it.icon}</span>${it.label}</a>`;
    }).join('');
})();
