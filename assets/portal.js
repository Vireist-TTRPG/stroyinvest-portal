/* ============================================================
   СЭД «Контур-ТО» 4.2.1 — клиент портала
   ============================================================ */
(function () {
    "use strict";

    var D = window.PORTAL_DATA;
    if (!D) return;

    var view = document.body.dataset.view;
    var qs   = new URLSearchParams(location.search);
    var SS   = window.sessionStorage;

    /* ---------- утилиты ---------- */
    function $(s, r) { return (r || document).querySelector(s); }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function nl2br(s) { return esc(s).replace(/\n/g, "<br>"); }
    function money(n) { return n.toLocaleString("ru-RU") + " ₽"; }
    function pad(n) { return n < 10 ? "0" + n : "" + n; }

    function toast(msg) {
        var t = $("#toast");
        if (!t) return;
        t.textContent = msg;
        t.hidden = false;
        clearTimeout(t._tid);
        t._tid = setTimeout(function () { t.hidden = true; }, 3400);
    }

    /* ---------- режим изъятия записей (СБ заказчика) ---------- */
    if (qs.has("sb")) {
        SS.setItem("sim_sb", qs.get("sb") === "0" ? "0" : "1");
    }
    function sbMode() { return SS.getItem("sim_sb") === "1"; }

    /* ============================================================
       ВХОД
       ============================================================ */
    if (view === "login") {
        if (SS.getItem("sim_auth") === "1") {
            var f0 = $("#login-form");
            if (f0) {
                var go = document.createElement("a");
                go.className = "btn btn-primary btn-block";
                go.href = "dashboard.html";
                go.style.marginTop = "10px";
                go.textContent = "Продолжить открытую сессию";
                f0.appendChild(go);
            }
        }

        var form = $("#login-form");
        var err  = $("#login-err");
        var uEl  = $("#f-user");
        var pEl  = $("#f-pass");

        function fail(msg) {
            err.textContent = msg;
            err.hidden = false;
            pEl.focus();
            pEl.select();
        }

        function enter(restored) {
            SS.setItem("sim_auth", "1");
            SS.setItem("sim_deadline", String(Date.now() + D.meta.sessionMinutes * 60000));
            SS.setItem("sim_hits", "0");
            if (restored) {
                toast("Сессия восстановлена из кэша. Режим: только чтение.");
                setTimeout(function () { location.href = "dashboard.html"; }, 620);
            } else {
                location.href = "dashboard.html";
            }
        }

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            err.hidden = true;
            var u = uEl.value.trim().toLowerCase();
            var p = pEl.value.trim();
            if (!u || !p) { fail("Заполните оба поля."); return; }
            if (u !== D.meta.user || p !== D.meta.pass) {
                fail("Неверная учётная запись или пароль. Попытка зарегистрирована.");
                return;
            }
            enter(false);
        });

        return;
    }

    /* ============================================================
       ВНУТРЕННИЕ СТРАНИЦЫ
       ============================================================ */
    if (SS.getItem("sim_auth") !== "1") {
        location.replace("index.html");
        return;
    }

    SS.setItem("sim_hits", String((parseInt(SS.getItem("sim_hits") || "0", 10) + 1)));

    /* ---------- иконки ---------- */
    var ICO = {
        grid:   '<path d="M2 2h6v6H2zM10 2h6v6h-6zM2 10h6v6H2zM10 10h6v6h-6z"/>',
        doc:    '<path d="M4 1.5h6.5L14 5v11.5H4z"/><path d="M10.5 1.5V5H14"/><path d="M6.5 8.5h5M6.5 11h5M6.5 13.5h3"/>',
        cube:   '<path d="M9 1.6 16 5.3v7.4L9 16.4 2 12.7V5.3z"/><path d="M2 5.3 9 9l7-3.7M9 9v7.4"/>',
        people: '<circle cx="6.5" cy="5.5" r="2.6"/><path d="M1.8 15c0-2.9 2.1-4.8 4.7-4.8s4.7 1.9 4.7 4.8"/><path d="M12 6.2a2.3 2.3 0 1 0 0-4.6M12.4 10.6c2.1.3 3.6 2 3.6 4.4"/>',
        mail:   '<path d="M1.8 3.6h14.4v10.8H1.8z"/><path d="m1.8 3.6 7.2 5.6 7.2-5.6"/>',
        warn:   '<path d="M9 1.8 17 15.6H1z"/><path d="M9 6.6v4.2M9 13.1v.1"/>',
        clock:  '<circle cx="9" cy="9" r="7.2"/><path d="M9 4.6V9l3 1.9"/>',
        ruble:  '<path d="M6 15V3h4.2a3.6 3.6 0 0 1 0 7.2H4"/><path d="M4 12.6h6.4"/>',
        book:   '<path d="M2.6 2.6h5.2c1 0 1.8.8 1.8 1.8V15a1.6 1.6 0 0 0-1.6-1.6H2.6z"/><path d="M15.4 2.6h-5.2c-1 0-1.8.8-1.8 1.8V15a1.6 1.6 0 0 1 1.6-1.6h5.4z"/>',
        shield: '<path d="M9 1.6 15.2 4v5.1c0 3.6-2.5 6.2-6.2 7.3-3.7-1.1-6.2-3.7-6.2-7.3V4z"/>',
        tag:    '<path d="M2.4 8.6V2.4h6.2l7 7-6.2 6.2z"/><circle cx="5.6" cy="5.6" r="1.1"/>',
        chart:  '<path d="M2.4 15.6h13.2"/><path d="M4.6 13V8M8 13V4.4M11.4 13v-6M14.8 13v-3"/>',
        help:   '<circle cx="9" cy="9" r="7.2"/><path d="M6.9 6.9a2.1 2.1 0 1 1 2.8 2c-.5.2-.7.6-.7 1.1v.4"/><path d="M9 13.3v.1"/>',
        file:   '<path d="M4 1.5h6.5L14 5v11.5H4z"/><path d="M10.5 1.5V5H14"/>'
    };
    function svg(name, cls) {
        return '<svg class="' + (cls || "") + '" viewBox="0 0 18 18" fill="none" stroke="currentColor" ' +
            'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            (ICO[name] || ICO.doc) + "</svg>";
    }

    /* ---------- шапка ---------- */
    $("#hdr").innerHTML =
        '<div class="hdr-in">' +
        '<div class="brand">' +
        '<span class="brand-mark" aria-hidden="true">СИМ</span>' +
        '<span class="brand-txt"><b>СТРОЙИНВЕСТ-М</b>' +
        "<i>Единый портал техобслуживания · " + esc(D.meta.zone) + "</i></span>" +
        "</div>" +
        '<div class="hdr-right">' +
        '<div class="sess">' +
        '<span class="sess-user">' + esc(D.meta.user) + "</span>" +
        '<span class="sess-ro">ТОЛЬКО ЧТЕНИЕ</span>' +
        '<span class="sess-clock" id="sess-clock">--:--</span>' +
        "</div>" +
        '<button class="menu-btn" id="menu-btn" type="button" aria-label="Разделы портала" aria-expanded="false" aria-controls="nav"><span></span></button>' +
        "</div>" +
        "</div>" +
        '<div class="safety-strip" aria-hidden="true"></div>' +
        '<div class="crumbs" id="crumbs"></div>';

    /* ---------- навигация ---------- */
    var navHTML = '<div class="nav-h">Разделы договора</div><ul class="nav-list">';
    D.sections.forEach(function (s) {
        var cur = (s.view === view) ||
            (view === "order" && s.view === "orders") ||
            (view === "employee" && s.view === "staff") ||
            (view === "message" && s.view === "mail");
        navHTML += '<li><a href="' + s.href + '"' + (cur ? ' aria-current="page"' : "") + ">" +
            svg(s.ico) + "<span>" + esc(s.t) + "</span>" +
            (s.tag ? '<span class="nav-tag' + (s.hot ? " hot" : "") + '">' + esc(s.tag) + "</span>" : "") +
            "</a></li>";
    });
    navHTML += '</ul><div class="nav-h">Прочие разделы</div><ul class="nav-list">';
    D.deadSections.forEach(function (s) {
        navHTML += '<li><a class="dead" href="notfound.html?reason=section&name=' + encodeURIComponent(s.t) + '">' +
            svg(s.ico) + "<span>" + esc(s.t) + "</span></a></li>";
    });
    navHTML += "</ul>" +
        '<div class="nav-foot">Уровень доступа ' + esc(D.meta.access) + ". Изменение и удаление записей в режиме чтения недоступны.<br><br>" +
        '<a href="index.html" id="logout">Завершить сессию</a></div>';
    $("#nav").innerHTML = navHTML;

    var backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);

    var menuBtn = $("#menu-btn");
    function setNav(open) {
        document.body.classList.toggle("nav-open", open);
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    menuBtn.addEventListener("click", function () {
        setNav(!document.body.classList.contains("nav-open"));
    });
    backdrop.addEventListener("click", function () { setNav(false); });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setNav(false);
    });
    $("#nav").addEventListener("click", function (e) {
        var a = e.target.closest("a");
        if (!a) return;
        if (a.id === "logout") {
            e.preventDefault();
            SS.removeItem("sim_auth");
            location.href = "index.html";
            return;
        }
        setNav(false);
    });

    /* ---------- сессия ---------- */
    if (!SS.getItem("sim_deadline")) {
        SS.setItem("sim_deadline", String(Date.now() + D.meta.sessionMinutes * 60000));
    }
    var clockEl = $("#sess-clock");
    var expiredShown = false;

    function tick() {
        var left = Math.max(0, Math.round((parseInt(SS.getItem("sim_deadline"), 10) - Date.now()) / 1000));
        var m = Math.floor(left / 60), s = left % 60;
        if (clockEl) {
            clockEl.textContent = pad(m) + ":" + pad(s);
            clockEl.classList.toggle("warn", left <= 600);
        }
        if (left === 0 && !expiredShown) {
            expiredShown = true;
            showExpired();
        }
    }
    function showExpired() {
        if ($("#expired-bar")) return;
        var bar = document.createElement("div");
        bar.id = "expired-bar";
        bar.className = "notice notice-danger";
        bar.innerHTML = '<span class="notice-ico" aria-hidden="true">!</span>' +
            "<p><b>Сессия истекла.</b> Дальнейшие запросы регистрируются как доступ вне окна. " +
            '<button class="btn btn-warn btn-sm" type="button" id="extend" style="margin-top:8px">Продлить на 15 минут</button></p>';
        var v = $("#view");
        v.parentNode.insertBefore(bar, v);
        $("#extend").addEventListener("click", function () {
            SS.setItem("sim_deadline", String(Date.now() + 15 * 60000));
            expiredShown = false;
            bar.remove();
            toast("Окно доступа продлено на 15 минут.");
        });
    }
    tick();
    setInterval(tick, 1000);

    /* ---------- подвал ---------- */
    $("#ftr").innerHTML =
        '<div class="ftr-in">' +
        '<div class="ftr-row">' +
        "<span>" + esc(D.meta.org) + "</span><span class=\"dot\">·</span>" +
        "<span>Договор " + esc(D.meta.contract) + "</span><span class=\"dot\">·</span>" +
        "<span>" + esc(D.meta.system) + ", сборка " + esc(D.meta.build) + "</span>" +
        "</div>" +
        '<div class="ftr-row ftr-log">' +
        "<span>Журнал доступа: записей в текущей сессии — " + esc(SS.getItem("sim_hits")) + "</span>" +
        "<span class=\"dot\">·</span><span>Уровень " + esc(D.meta.access) + "</span>" +
        "<span class=\"dot\">·</span><span>Выгрузка от " + esc(D.meta.today) + "</span>" +
        "</div>" +
        '<div class="ftr-legal">Все действия в системе регистрируются. Запросы вне зоны обслуживания требуют санкции ' +
        "службы безопасности заказчика. Копирование и распространение служебных данных без согласования " +
        "не допускается.</div>" +
        "</div>";

    /* ---------- хлебные крошки ---------- */
    function crumbs(items) {
        var h = '<a href="dashboard.html">Портал</a>';
        items.forEach(function (it, i) {
            h += '<span class="sep">/</span>';
            h += (i === items.length - 1 || !it[1]) ? "<b>" + esc(it[0]) + "</b>"
                : '<a href="' + it[1] + '">' + esc(it[0]) + "</a>";
        });
        $("#crumbs").innerHTML = h;
    }

    /* ---------- общие блоки ---------- */
    function pageHead(title, sub) {
        return '<div class="page-head"><h1>' + esc(title) + "</h1>" +
            (sub ? '<div class="sub">' + sub + "</div>" : "") + "</div>";
    }
    function sbStrip() {
        if (!sbMode()) return "";
        return '<div class="sb-strip"><span>' +
            "<b>Часть записей изъята.</b> Выгрузка выполняется по запросу службы безопасности заказчика " +
            "(исх. № 09-1104). Восстановление изъятых записей — через оператора Управления, вн. 44-12." +
            "</span></div>";
    }
    function statusChip(text, kind) {
        return '<span class="st st-' + (kind || "mute") + '">' + esc(text) + "</span>";
    }
    function kvRows(rows) {
        return "<dl class=\"kv\">" + rows.map(function (r) {
            return '<div' + (r[2] ? ' class="hot"' : "") + "><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>";
        }).join("") + "</dl>";
    }
    function linkRow(links) {
        if (!links || !links.length) return "";
        return '<div class="card-f" style="display:flex;flex-wrap:wrap;gap:8px">' +
            links.map(function (l) {
                return '<a class="btn btn-ghost btn-sm" href="' + l[0] + '">' + esc(l[1]) + "</a>";
            }).join("") + "</div>";
    }

    /* ============================================================
       ПРЕДСТАВЛЕНИЯ
       ============================================================ */
    var V = {};

    /* ---------- сводка ---------- */
    V.dashboard = function () {
        crumbs([["Сводка"]]);
        var h = pageHead("Сводка по зоне обслуживания",
            "Договор <b>" + esc(D.meta.contract) + "</b> · заказчик <b>" + esc(D.meta.client) + "</b> · данные на <b>" + esc(D.meta.today) + "</b>");

        h += '<div class="notice notice-warn"><span class="notice-ico" aria-hidden="true">!</span>' +
            "<p><b>Сессия восстановлена из кэша служебного терминала.</b> Учётная запись " +
            esc(D.meta.user) + ", уровень " + esc(D.meta.access) + ". Режим: только чтение. " +
            "Изменение и удаление записей недоступны.</p></div>";

        h += sbStrip();

        h += '<div class="tiles">' +
            '<div class="tile"><div class="tile-k">Объектов на обслуживании</div><div class="tile-v">4</div><div class="tile-n">Пресненский район</div></div>' +
            '<div class="tile t-ok"><div class="tile-k">Активных нарядов</div><div class="tile-v">1</div><div class="tile-n">№ 4451, сегодня 22:00</div></div>' +
            '<div class="tile t-danger"><div class="tile-k">Аварийных закрытий<br>за 30 дней</div><div class="tile-v">2</div><div class="tile-n">№ 4412, № 4438</div></div>' +
            '<div class="tile t-warn"><div class="tile-k">Последний вход</div><div class="tile-v small">18.09.2054<br>19:31</div><div class="tile-n">терминал МВ-ЭСТ/04</div></div>' +
            "</div>";

        h += '<div class="banner"><div class="banner-in">' +
            '<svg class="banner-logo" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
            '<circle cx="32" cy="32" r="29" stroke="#f2b705" stroke-width="2"/>' +
            '<circle cx="32" cy="32" r="6" fill="#f2b705"/>' +
            '<ellipse cx="32" cy="32" rx="26" ry="10.5" stroke="#7fd4e0" stroke-width="1.8"/>' +
            '<ellipse cx="32" cy="32" rx="26" ry="10.5" stroke="#7fd4e0" stroke-width="1.8" transform="rotate(60 32 32)"/>' +
            '<ellipse cx="32" cy="32" rx="26" ry="10.5" stroke="#7fd4e0" stroke-width="1.8" transform="rotate(120 32 32)"/>' +
            "</svg>" +
            '<div class="banner-txt">' +
            '<div class="banner-k">Концерн «Урал-Кинетика»</div>' +
            '<div class="banner-s">БЕЗОПАСНОСТЬ — НАШ ПРОДУКТ</div>' +
            '<p class="banner-p">Энергия, вода и воздух Пресненского яруса. Единый контур ответственности.</p>' +
            '<span class="banner-badge">12 ЛЕТ БЕЗ ПРОИСШЕСТВИЙ НА ОБЪЕКТАХ КЛАССА I</span>' +
            "</div></div></div>";

        h += '<div class="card"><div class="card-h"><h2>Объявления отдела эксплуатации</h2><span class="hint">2 записи</span></div>' +
            '<div class="card-b">' +
            '<p><b>17.09.2054.</b> С 01.10.2054 обслуживание объектов класса I переведено на усиленный регламент. ' +
            "Приостановка плановых работ допускается только по письменному согласованию с отделом эксплуатации.</p>" +
            '<p class="mute" style="margin-top:10px"><b>09.09.2054.</b> Подведены итоги программы оптимизации затрат на ТО. ' +
            'Подробности в разделе «Служебная переписка».</p>' +
            "</div></div>";

        h += '<div class="card"><div class="card-h"><h2>Разделы портала</h2><span class="hint">уровень ' + esc(D.meta.access) + "</span></div>" +
            '<div class="card-b"><div class="sec-grid">';
        D.sections.forEach(function (s) {
            if (s.view === "dashboard") return;
            h += '<a class="sec" href="' + s.href + '"><span class="sec-ico">' + svg(s.ico) + "</span>" +
                "<span><span class=\"sec-t\">" + esc(s.t) + '</span><span class="sec-d"><br>' + esc(s.d) + "</span></span></a>";
        });
        D.deadSections.slice(0, 2).forEach(function (s) {
            h += '<a class="sec dead" href="notfound.html?reason=section&name=' + encodeURIComponent(s.t) + '">' +
                '<span class="sec-ico">' + svg(s.ico) + "</span>" +
                "<span><span class=\"sec-t\">" + esc(s.t) + '</span><span class="sec-d"><br>' + esc(s.d) + "</span></span></a>";
        });
        h += "</div></div>" +
            '<div class="card-f">Разделы, не входящие в зону обслуживания, открываются по санкции службы безопасности заказчика.</div></div>';

        return h;
    };

    /* ---------- наряды ---------- */
    V.orders = function () {
        crumbs([["Наряды-заказы"]]);
        var h = pageHead("Наряды-заказы", "Период 08.09.2054 — 24.09.2054 · договор <b>" + esc(D.meta.contract) + "</b> · 8 записей");
        h += sbStrip();
        h += '<div class="notice notice-mute"><span class="notice-ico" aria-hidden="true">i</span>' +
            "<p>Записи со статусом «Закрыт» и «Отклонён» переданы в архив. Открытие архивной записи требует санкции СБ заказчика.</p></div>";

        h += '<div class="card"><div class="card-h"><h2>Перечень нарядов</h2><span class="hint">сортировка по дате</span></div><div class="card-b tight"><div class="tbl-scroll"><table class="tbl">' +
            "<thead><tr><th>№</th><th>Объект</th><th>Дата</th><th>Тип работ</th><th>Исполнитель</th><th>Статус</th></tr></thead><tbody>";

        D.orders.forEach(function (o) {
            var noCell = o.open
                ? '<a class="doc-link" href="order.html?id=' + o.no + '">' + o.no + "</a>"
                : '<a class="doc-link" href="notfound.html?reason=archive&doc=' + o.no + '" style="color:var(--ink-3)">' + o.no + "</a>";
            h += '<tr class="' + (o.kind === "danger" || o.kind === "warn" || o.kind === "ok" ? "row-hot" : "row-dead") + '">' +
                '<td data-label="№" class="num">' + noCell + "</td>" +
                '<td data-label="Объект">' + esc(o.obj) + "</td>" +
                '<td data-label="Дата" class="num">' + esc(o.date) + "</td>" +
                '<td data-label="Тип работ" class="cell-full">' + esc(o.type) + "</td>" +
                '<td data-label="Исполнитель">' + esc(o.who) + "</td>" +
                '<td data-label="Статус">' + statusChip(o.status, o.kind) + "</td></tr>";
        });

        h += "</tbody></table></div></div>" +
            '<div class="card-f">Наряды формируются автоматически по графику ТО либо по обращению эксплуатирующей службы.</div></div>';
        return h;
    };

    /* ---------- карточка наряда ---------- */
    V.order = function () {
        var id = qs.get("id");
        var c  = D.orderCards[id];
        if (!c) { location.replace("notfound.html?reason=archive&doc=" + encodeURIComponent(id || "—")); return ""; }

        crumbs([["Наряды-заказы", "orders.html"], ["№ " + id]]);
        var h = '<div class="doc"><div class="doc-top">' +
            "<div><div class=\"doc-no\">НАРЯД-ЗАКАЗ № " + esc(id) + "</div>" +
            '<div class="doc-title">' + esc(c.title) + "</div>" +
            '<div class="doc-meta">Договор ' + esc(D.meta.contract) + " · выгрузка от " + esc(D.meta.today) + "</div></div>" +
            statusChip(c.status, c.kind) + "</div>";
        h += kvRows(c.rows);
        c.marks.forEach(function (m) {
            h += '<p class="doc-note"><b>' + esc(m[0]) + ".</b> " + esc(m[1]) + "</p>";
        });
        h += linkRow(c.links) + "</div>";
        h += '<p class="mute" style="font-size:11.5px">Документ сформирован СЭД «Контур-ТО». Подписи и отметки приведены в соответствии с журналом регистрации.</p>';
        return h;
    };

    /* ---------- объекты ---------- */
    V.objects = function () {
        crumbs([["Объекты обслуживания"]]);
        var h = pageHead("Объекты обслуживания", "Перечень по договору <b>" + esc(D.meta.contract) + "</b> · заказчик <b>" + esc(D.meta.client) + "</b>");
        h += sbStrip();
        h += '<div class="notice notice-info"><span class="notice-ico" aria-hidden="true">i</span>' +
            "<p><b>Единый договор обслуживания.</b> Допуск серии МР-7 действует на все объекты перечня. " +
            "Разграничение по объектам не предусмотрено.</p></div>";

        h += '<div class="card"><div class="card-h"><h2>Перечень объектов</h2><span class="hint">4 записи</span></div><div class="card-b tight"><div class="tbl-scroll"><table class="tbl">' +
            "<thead><tr><th>Объект</th><th>Ресурс</th><th>Класс</th><th>Адрес</th><th>Допуск</th></tr></thead><tbody>";
        D.objects.forEach(function (o) {
            h += "<tr>" +
                '<td data-label="Объект" class="cell-full"><b>' + esc(o.name) + '</b><span class="cell-sub">' + esc(o.note) + "</span></td>" +
                '<td data-label="Ресурс">' + esc(o.resource) + "</td>" +
                '<td data-label="Класс">' + statusChip("Класс " + o.cls, o.cls === "I" ? "danger" : "warn") + "</td>" +
                '<td data-label="Адрес">' + esc(o.addr) + "</td>" +
                '<td data-label="Допуск" class="num">' + esc(o.access) + "</td></tr>";
        });
        h += "</tbody></table></div></div>" +
            '<div class="card-f">Класс опасности присваивается заказчиком. Даты и окна работ приведены в разделе «Наряды-заказы».</div></div>';

        h += '<div class="card"><div class="card-h"><h2>Условия доступа</h2></div><div class="card-b">' +
            "<p>Работы на объектах класса I выполняются в сопровождении представителя службы безопасности заказчика. " +
            "Проход через сервисные коллекторы и шлюзы — по действующему допуску серии МР-7 без дополнительного ордера.</p>" +
            '<p class="mute" style="margin-top:8px">Отзыв допуска выполняется автоматически при закрытии всей активной отчётности сотрудника. ' +
            "Ручное переопределение доступно куратору договора.</p></div></div>";
        return h;
    };

    /* ---------- персонал ---------- */
    V.staff = function () {
        crumbs([["Персонал"]]);
        var h = pageHead("Персонал", "Сотрудники, закреплённые за договором <b>" + esc(D.meta.contract) + "</b> · 6 карточек");
        h += sbStrip();
        h += '<div class="card"><div class="card-h"><h2>Личные карточки</h2><span class="hint">уровень ' + esc(D.meta.access) + "</span></div><div class=\"card-b tight\"><div class=\"tbl-scroll\"><table class=\"tbl\">" +
            "<thead><tr><th>Таб. №</th><th>ФИО</th><th>Должность</th><th>Статус</th></tr></thead><tbody>";
        D.staff.forEach(function (s) {
            var tab = s.open
                ? '<a class="doc-link" href="employee.html?id=' + s.id + '">' + esc(s.tab) + "</a>"
                : '<a class="doc-link" href="notfound.html?reason=personnel&doc=' + encodeURIComponent(s.tab) + '" style="color:var(--ink-3)">' + esc(s.tab) + "</a>";
            h += '<tr class="' + (s.kind === "danger" ? "row-hot" : "") + '">' +
                '<td data-label="Таб. №" class="num">' + tab + "</td>" +
                '<td data-label="ФИО"><b>' + esc(s.fio) + "</b></td>" +
                '<td data-label="Должность" class="cell-full">' + esc(s.pos) + "</td>" +
                '<td data-label="Статус">' + statusChip(s.status, s.kind) + "</td></tr>";
        });
        h += "</tbody></table></div></div>" +
            '<div class="card-f">Персональные данные сотрудников без действующего закрепления за договором доступны по санкции отдела кадров.</div></div>';
        return h;
    };

    /* ---------- личная карточка ---------- */
    V.employee = function () {
        var id = qs.get("id");
        var e  = D.employees[id];
        if (!e) { location.replace("notfound.html?reason=personnel&doc=" + encodeURIComponent(id || "—")); return ""; }

        crumbs([["Персонал", "staff.html"], [e.fio]]);
        var h = '<div class="doc"><div class="doc-top">' +
            "<div><div class=\"doc-no\">ЛИЧНАЯ КАРТОЧКА · ТАБ. " + esc(e.tab) + "</div>" +
            '<div class="doc-title">' + esc(e.fio) + "</div>" +
            '<div class="doc-meta">Договор ' + esc(D.meta.contract) + "</div></div>" +
            statusChip(e.status, e.kind) + "</div>";
        h += kvRows(e.rows);
        h += "</div>";

        e.blocks.forEach(function (b) {
            h += '<div class="card"><div class="card-h"><h2>' + esc(b.h) + "</h2></div><div class=\"card-b\">" +
                b.p.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div></div>";
        });

        h += '<div class="card"><div class="card-h"><h2>Связанные документы</h2></div>' + linkRow(e.links) + "</div>";
        return h;
    };

    /* ---------- переписка ---------- */
    V.mail = function () {
        crumbs([["Служебная переписка"]]);
        var h = pageHead("Служебная переписка", "Зарегистрированные обращения и уведомления · 7 записей");
        h += sbStrip();
        h += '<div class="notice notice-mute"><span class="notice-ico" aria-hidden="true">i</span>' +
            "<p>Переписка приведена в порядке регистрации. Вложения доступны только в исходной СЭД; в режиме чтения отображается перечень.</p></div>";

        h += '<div class="card"><div class="card-h"><h2>Входящие и исходящие</h2><span class="hint">7 записей</span></div><ul class="mail-list">';
        D.mail.forEach(function (m) {
            var flag = m.flag === "reg" ? '<span class="ml-flag reg">ЗАРЕГИСТРИРОВАНО</span>'
                : m.flag === "auto" ? '<span class="ml-flag auto">АВТО</span>' : "";
            var red = (m.id === "05" && sbMode()) ? ' <span class="ml-flag auto">ИЗЪЯТО</span>' : "";
            h += '<li><a href="message.html?id=' + m.id + '">' +
                '<div class="ml-top"><span class="ml-from">' + esc(m.from) + '</span><span class="ml-date">' + esc(m.date) + "</span></div>" +
                '<div class="ml-subj">' + esc(m.subj) + flag + red + "</div>" +
                '<div class="ml-to">Кому: ' + esc(m.to) + "</div></a></li>";
        });
        h += "</ul></div>";
        return h;
    };

    /* ---------- письмо ---------- */
    V.message = function () {
        var id = qs.get("id");
        var m  = D.messages[id];
        if (!m) { location.replace("notfound.html?reason=archive&doc=" + encodeURIComponent(id || "—")); return ""; }

        crumbs([["Служебная переписка", "mail.html"], ["Письмо № " + id]]);

        var h = '<div class="letter"><div class="letter-h">' +
            '<div class="letter-subj">' + esc(m.subj) + "</div>" +
            '<dl class="letter-rows">' +
            "<div><dt>От</dt><dd>" + esc(m.from) + "</dd></div>" +
            "<div><dt>Кому</dt><dd>" + esc(m.to) + "</dd></div>" +
            (m.copy ? "<div><dt>Копия</dt><dd>" + esc(m.copy) + "</dd></div>" : "") +
            "<div><dt>Дата</dt><dd>" + esc(m.date) + "</dd></div>" +
            "<div><dt>Рег.</dt><dd>" + esc(m.reg) + "</dd></div>" +
            "</dl></div>";

        if (m.redact && sbMode()) {
            h += '<div class="redacted"><b>Текст письма изъят из выгрузки.</b>' +
                "Основание: запрос службы безопасности заказчика, исх. № 09-1104 от 18.09.2054. " +
                "Заголовок и регистрационные данные сохранены. Восстановление — через оператора Управления, вн. 44-12.</div>";
        } else {
            h += '<div class="letter-b">' + m.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
                '<div class="sig">' + nl2br(m.sig) + "</div></div>";
        }

        if (m.attach && m.attach.length) {
            h += '<div class="attach">' + m.attach.map(function (a) {
                return '<span class="attach-i">' + svg("file") + esc(a) + "</span>";
            }).join("") + "</div>";
        }

        h += '<div class="card-f">Письмо зарегистрировано в СЭД. Изменение и удаление в режиме чтения недоступны.</div></div>';

        var others = D.mail.filter(function (x) { return x.id !== id; }).slice(0, 3);
        h += '<div class="card" style="margin-top:14px"><div class="card-h"><h2>Другие записи</h2></div><ul class="mail-list">' +
            others.map(function (o) {
                return '<li><a href="message.html?id=' + o.id + '"><div class="ml-top"><span class="ml-from">' + esc(o.from) +
                    '</span><span class="ml-date">' + esc(o.date) + '</span></div><div class="ml-subj">' + esc(o.subj) + "</div></a></li>";
            }).join("") + "</ul>" + linkRow([["mail.html","Весь список"]]) + "</div>";
        return h;
    };

    /* ---------- акт ---------- */
    V.incident = function () {
        crumbs([["Акты по инцидентам"]]);
        var I = D.incident;
        var h = pageHead("Акты по инцидентам", "Договор <b>" + esc(D.meta.contract) + "</b> · 1 акт, 1 приложение");
        h += sbStrip();

        h += '<div class="doc"><div class="doc-top">' +
            "<div><div class=\"doc-no\">" + esc(I.no) + " ОТ " + esc(I.date) + "</div>" +
            '<div class="doc-title">Водоочистной узел «Гидра-7»</div>' +
            '<div class="doc-meta">Утверждён отделом эксплуатации</div></div>' +
            statusChip("Закрыт", "mute") + "</div>" + kvRows(I.rows) + "</div>";

        h += '<div class="card"><div class="card-h"><h2>Приложение 3</h2><span class="hint">утверждено заказчиком</span></div>' +
            '<div class="card-b" style="padding-bottom:0"><p class="mute" style="font-size:12.5px">Перечень объектов жизнеобеспечения Пресненского яруса по классу критичности. ' +
            "Порядок соответствует приоритету восстановления при аварийных ситуациях.</p></div>" +
            '<div class="card-b tight"><div class="tbl-scroll"><table class="tbl">' +
            "<thead><tr><th>№</th><th>Ресурс</th><th>Объект</th><th>Класс</th></tr></thead><tbody>";
        I.appendix.forEach(function (r) {
            h += "<tr><td data-label=\"№\" class=\"num\">" + esc(r[0]) + "</td>" +
                "<td data-label=\"Ресурс\"><b>" + esc(r[1]) + "</b></td>" +
                "<td data-label=\"Объект\" class=\"cell-full\">" + esc(r[2]) + "</td>" +
                "<td data-label=\"Класс\">" + statusChip(r[3], r[3] === "I" ? "danger" : "warn") + "</td></tr>";
        });
        h += "</tbody></table></div></div>" +
            '<div class="card-f">Приложение является неотъемлемой частью акта. Изменение перечня — только по согласованию с заказчиком.</div></div>';

        h += '<div class="card"><div class="card-h"><h2>Связанные записи</h2></div>' +
            linkRow([["order.html?id=4412","Наряд 4412"],["objects.html","Объекты обслуживания"],["message.html?id=01","Обращение от 02.06.2054"]]) + "</div>";
        return h;
    };

    /* ---------- график дежурств ---------- */
    V.shifts = function () {
        crumbs([["График дежурств"]]);
        var S = D.shifts;
        var h = pageHead("График дежурств", "Объект <b>" + esc(S.obj) + "</b> · смена <b>" + esc(S.window) + "</b>");
        h += sbStrip();
        h += '<div class="notice notice-info"><span class="notice-ico" aria-hidden="true">i</span>' +
            "<p>Персонал заказчика и подрядчика, допущенный на объект в текущие сутки. Доступ подрядчика к графику — только чтение. " +
            "<b>Всего на смене: 8 человек.</b></p></div>";

        h += '<div class="card"><div class="card-h"><h2>Состав смены</h2><span class="hint">8 записей</span></div><div class="card-b tight"><div class="tbl-scroll"><table class="tbl">' +
            "<thead><tr><th>Таб. №</th><th>ФИО</th><th>Должность</th><th>Организация</th><th>Допуск</th></tr></thead><tbody>";
        S.roster.forEach(function (r) {
            h += "<tr><td data-label=\"Таб. №\" class=\"num\">" + esc(r[0]) + "</td>" +
                "<td data-label=\"ФИО\"><b>" + esc(r[1]) + "</b></td>" +
                "<td data-label=\"Должность\" class=\"cell-full\">" + esc(r[2]) + "</td>" +
                "<td data-label=\"Организация\">" + esc(r[3]) + "</td>" +
                "<td data-label=\"Допуск\">" + statusChip(r[4], "ok") + "</td></tr>";
        });
        h += "</tbody></table></div></div>" +
            '<div class="card-f">Отметка о допуске проставляется при проходе через шлюз. Отметка о выходе проставляется при сдаче смены.</div></div>';

        h += '<div class="card"><div class="card-h"><h2>Примечания</h2></div><div class="card-b">' +
            "<p>Смена заступает в полном составе. Отстранение персонала от работы оформляется отдельным распоряжением эксплуатирующей службы с указанием зоны размещения.</p>" +
            '<p class="mute" style="margin-top:8px">Отметок об отстранении на текущие сутки не зарегистрировано.</p></div>' +
            linkRow([["order.html?id=4451","Наряд 4451"],["employee.html?id=011","Инженер смены"]]) + "</div>";
        return h;
    };

    /* ---------- реестр расчётов ---------- */
    var finState = { page: 1, sort: null, dir: 1, per: 20 };

    V.finance = function () {
        crumbs([["Реестр расчётов"]]);
        var h = pageHead("Реестр расчётов", "Договор <b>" + esc(D.meta.contract) + "</b> · 40 операций · период 05.07.2054 — 17.09.2054");
        h += sbStrip();
        h += '<div class="notice notice-mute"><span class="notice-ico" aria-hidden="true">i</span>' +
            "<p>Реестр приведён в порядке регистрации операций, включая транзитные и софинансируемые платежи. " +
            "Хронологический порядок дат не гарантируется. Поиск по реестру в режиме чтения не предусмотрен.</p></div>";
        h += '<div class="card"><div class="card-h"><h2>Платежи по договору</h2><span class="hint" id="fin-hint"></span></div>' +
            '<div class="card-b tight" id="fin-body"></div><div id="fin-pager"></div>' +
            '<div class="card-f">Суммы указаны с учётом НДС. Основание платежа приведено в назначении операции.</div></div>';
        setTimeout(renderFinance, 0);
        return h;
    };

    function financeRows() {
        var rows = D.finance.slice();
        if (finState.sort !== null) {
            var i = finState.sort, dir = finState.dir;
            rows.sort(function (a, b) {
                var x = a[i], y = b[i];
                if (i === 1) {
                    var pa = x.split("."), pb = y.split(".");
                    x = pa[2] + pa[1] + pa[0]; y = pb[2] + pb[1] + pb[0];
                }
                if (typeof x === "number") return (x - y) * dir;
                return String(x).localeCompare(String(y), "ru") * dir;
            });
        }
        return rows;
    }

    function renderFinance() {
        var body = $("#fin-body");
        if (!body) return;
        var rows  = financeRows();
        var total = rows.length;
        var pages = Math.ceil(total / finState.per);
        if (finState.page > pages) finState.page = pages;
        var start = (finState.page - 1) * finState.per;
        var slice = rows.slice(start, start + finState.per);

        var cols = [
            { i: 0, t: "№",           cls: "num" },
            { i: 1, t: "Дата",        cls: "num" },
            { i: 2, t: "Плательщик",  cls: "" },
            { i: 3, t: "Получатель",  cls: "" },
            { i: 4, t: "Сумма",       cls: "num r" },
            { i: 5, t: "Назначение",  cls: "cell-full" }
        ];

        var h = '<div class="tbl-scroll"><table class="tbl"><thead><tr>';
        cols.forEach(function (c) {
            var isSorted = finState.sort === c.i;
            h += '<th class="sortable" data-col="' + c.i + '"' +
                (isSorted ? ' aria-sort="' + (finState.dir === 1 ? "ascending" : "descending") + '"' : "") +
                ">" + esc(c.t) + '<span class="arrow">' + (isSorted ? (finState.dir === 1 ? "▲" : "▼") : "↕") + "</span></th>";
        });
        h += "</tr></thead><tbody>";

        slice.forEach(function (r) {
            var redacted = r[6] && sbMode();
            h += '<tr class="' + (redacted ? "row-redacted" : "") + '">';
            if (redacted) {
                h += '<td data-label="№" class="num">' + r[0] + "</td>" +
                    '<td data-label="Дата" class="num">' + esc(r[1]) + "</td>" +
                    '<td data-label="Плательщик">—</td><td data-label="Получатель">—</td>' +
                    '<td data-label="Сумма" class="num r">—</td>' +
                    '<td data-label="Назначение" class="cell-full">Запись изъята по запросу СБ заказчика, исх. № 09-1104</td>';
            } else {
                h += '<td data-label="№" class="num">' + r[0] + "</td>" +
                    '<td data-label="Дата" class="num">' + esc(r[1]) + "</td>" +
                    "<td data-label=\"Плательщик\">" + esc(r[2]) + "</td>" +
                    "<td data-label=\"Получатель\"><b>" + esc(r[3]) + "</b></td>" +
                    '<td data-label="Сумма" class="num r">' + money(r[4]) + "</td>" +
                    '<td data-label="Назначение" class="cell-full">' + esc(r[5]) + "</td>";
            }
            h += "</tr>";
        });
        h += "</tbody></table></div>";
        body.innerHTML = h;

        $("#fin-hint").textContent = "стр. " + finState.page + " из " + pages;

        var pg = '<div class="pager">';
        pg += '<button type="button" data-pg="prev"' + (finState.page === 1 ? " disabled" : "") + ' aria-label="Предыдущая страница">‹</button>';
        for (var p = 1; p <= pages; p++) {
            pg += '<button type="button" data-pg="' + p + '"' + (p === finState.page ? ' aria-current="true"' : "") + ">" + p + "</button>";
        }
        pg += '<button type="button" data-pg="next"' + (finState.page === pages ? " disabled" : "") + ' aria-label="Следующая страница">›</button>';
        pg += '<div class="pinfo">Показаны записи ' + (start + 1) + "–" + Math.min(start + finState.per, total) + " из " + total + "</div></div>";
        $("#fin-pager").innerHTML = pg;

        body.querySelectorAll("th.sortable").forEach(function (th) {
            th.addEventListener("click", function () {
                var c = parseInt(th.dataset.col, 10);
                if (finState.sort === c) finState.dir *= -1;
                else { finState.sort = c; finState.dir = 1; }
                renderFinance();
            });
        });
        $("#fin-pager").querySelectorAll("button[data-pg]").forEach(function (b) {
            b.addEventListener("click", function () {
                var v = b.dataset.pg;
                if (v === "prev") finState.page = Math.max(1, finState.page - 1);
                else if (v === "next") finState.page = Math.min(pages, finState.page + 1);
                else finState.page = parseInt(v, 10);
                renderFinance();
                var card = $("#fin-body");
                if (card) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
            });
        });
    }

    /* ---------- 404 / архив ---------- */
    V.notfound = function () {
        var reason = qs.get("reason") || "section";
        var name   = qs.get("name") || "";
        var doc    = qs.get("doc") || "";

        var cfg = {
            section: {
                code: "404",
                title: name ? "Раздел «" + name + "»" : "Раздел",
                lead: "Запрошенный раздел не входит в зону обслуживания по договору " + D.meta.contract + ".",
                list: [
                    "Раздел не опубликован для уровня доступа " + D.meta.access + ".",
                    "Доступ открывается по санкции службы безопасности заказчика.",
                    "Заявка обрабатывается в течение 3 рабочих дней."
                ],
                ticket: "Заявка на доступ № Д-" + (1000 + Math.floor(Math.random() * 8999)) + " зарегистрирована автоматически.\nСтатус: в очереди. Ответственный: администратор договора."
            },
            archive: {
                code: "404",
                title: "Запись " + (doc ? "№ " + doc : ""),
                lead: "Запись передана в архив и не доступна в оперативной выгрузке.",
                list: [
                    "Архивные записи открываются по санкции службы безопасности заказчика.",
                    "В режиме «только чтение» выгрузка архива не выполняется.",
                    "Запрос можно направить через оператора Управления, вн. 44-12."
                ],
                ticket: "Запрос к архиву № А-" + (1000 + Math.floor(Math.random() * 8999)) + " зарегистрирован.\nСтатус: ожидает санкции. Срок ответа: до 5 рабочих дней."
            },
            personnel: {
                code: "403",
                title: "Персональные данные " + (doc ? "(" + doc + ")" : ""),
                lead: "Карточка сотрудника не входит в перечень закрепления за договором " + D.meta.contract + ".",
                list: [
                    "Персональные данные выдаются по запросу отдела кадров.",
                    "Основание: служебная необходимость, подтверждённая руководителем.",
                    "Уровень доступа " + D.meta.access + " не позволяет открыть карточку."
                ],
                ticket: "Запрос № К-" + (1000 + Math.floor(Math.random() * 8999)) + " зарегистрирован.\nСтатус: отклонён автоматически. Требуется повторное обращение с основанием."
            }
        }[reason] || null;

        if (!cfg) { location.replace("dashboard.html"); return ""; }

        crumbs([["Раздел недоступен"]]);

        var h = '<div class="err-wrap"><div class="err-code">' + cfg.code + "</div>" +
            '<div class="err-box"><div class="card-h"><h2>' + esc(cfg.title) + "</h2>" +
            '<span class="hint">СЭД «Контур-ТО»</span></div><div class="card-b">' +
            "<p>" + esc(cfg.lead) + "</p>" +
            '<ul class="err-list">' + cfg.list.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" +
            '<div class="err-ticket">' + nl2br(cfg.ticket) + "</div></div>" +
            '<div class="err-actions">' +
            '<a class="btn btn-ghost btn-sm" href="dashboard.html">К сводке</a>' +
            '<a class="btn btn-ghost btn-sm" href="orders.html">Наряды-заказы</a>' +
            '<button class="btn btn-ghost btn-sm" type="button" id="err-back">Назад</button>' +
            "</div></div>" +
            '<p class="mute" style="font-size:11.5px;margin-top:14px">Если вы считаете, что раздел должен быть доступен, обратитесь к администратору договора. ' +
            "Обращения в нерабочее время регистрируются автоматически.</p></div>";

        setTimeout(function () {
            var b = $("#err-back");
            if (b) b.addEventListener("click", function () {
                if (history.length > 1) history.back();
                else location.href = "dashboard.html";
            });
        }, 0);
        return h;
    };

    /* ---------- отрисовка ---------- */
    var renderer = V[view];
    var out = renderer ? renderer() : V.dashboard();
    if (out) {
        $("#view").innerHTML = out;
        document.title = ($(".page-head h1") ? $(".page-head h1").textContent + " · " : "") + "СтройИнвест-М";
    }

    if (sbMode()) {
        setTimeout(function () { toast("Выгрузка ограничена: часть записей изъята по запросу СБ заказчика."); }, 500);
    }
})();