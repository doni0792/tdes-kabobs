/* TDES · tampilan brand Kabobs Premium Kebab (logo resmi + landing page) */
(function () {
  window.TDES_LOGO = 'img/logo.png';
  App.renderLogin = function () {
    $('#boot').classList.add('hidden');
    document.title = 'TDES · Kabobs Premium Kebab';
    var feats = [['book', 'Learning Management', 'PIQ Self Learning, materi & post-test'], ['users', 'Development Program', 'Crew, Leader & onboarding'],
      ['award', 'Assessment & Kompetensi', 'Mengukur kesiapan setiap jenjang'], ['chart', 'Talent Analytics', 'Data pengembangan tim real-time']];
    $('#app').innerHTML = '<div class="k-login"><section class="k-hero"><div class="dots"></div><div class="leaf l1"></div><div class="leaf l2"></div><div class="leaf l3"></div>' +
      '<div class="top"><div class="k-badge"><img src="' + TDES_LOGO + '" alt="Kabobs Premium Kebab"></div>' +
      '<h1>Talent Development <span>Enterprise</span> System</h1>' +
      '<div class="lead">Platform pengembangan talenta Kabobs Premium Kebab: pembelajaran, program pengembangan Crew & Leader, assessment kompetensi, hingga kesiapan karier setiap karyawan.</div>' +
      '<div class="k-feats">' + feats.map(function (f) { return '<div class="k-feat"><i>' + ic(f[0]) + '</i><div><b>' + f[1] + '</b><span>' + f[2] + '</span></div></div>'; }).join('') + '</div></div>' +
      '<div class="foot">Kabobs Premium Kebab · Talent Development</div></section>' +
      '<section class="k-panel"><div class="k-card"><div class="mark"><img src="img/mark.png" alt=""></div><div id="lc"></div>' +
      '<div class="k-help">Butuh bantuan masuk? Hubungi tim Talent Development.</div></div></section></div>';
    App.loginStep1();
  };
})();
