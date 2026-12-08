/**
 * script.js : images génératives et interactions du portfolio
 * Partie A : images génératives (canvas) : réseau du hero et vagues de la section Formations
 * Partie B : interactions de la page (menu, terminal, apparition au défilement,
 *            lien actif, filtres, copie de l'email, retour en haut)
 */

// ===================================================================
// Partie A : images génératives
// ===================================================================
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Couleurs au format RGB, reprises du thème (--accent et --accent-2 dans style.css)
  const CYAN = "85, 214, 194";
  const GREEN = "244, 184, 96";

  // Adapte la taille du canvas à l'écran, en restant net sur les écrans haute densité
  const fitCanvas = (canvas, ctx) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  };

  // Scène 1 : particules reliées, qui suivent la souris
  const networkScene = (canvas, ctx) => {
    const mouse = { x: null, y: null };
    let size = { width: 0, height: 0 };
    let points = [];

    // Le parent (la section hero) reçoit les mouvements de souris sur toute sa surface
    const area = canvas.parentElement;
    area.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    });
    area.addEventListener("pointerleave", () => {
      mouse.x = null;
      mouse.y = null;
    });

    return {
      resize() {
        size = fitCanvas(canvas, ctx);
        // Nombre de particules proportionnel à la surface, avec une limite pour rester fluide
        const count = Math.min(80, Math.floor((size.width * size.height) / 15000));
        points = Array.from({ length: count }, () => ({
          x: Math.random() * size.width,
          y: Math.random() * size.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
        }));
      },

      draw() {
        const { width, height } = size;
        ctx.clearRect(0, 0, width, height);

        // Déplacement, avec rebond sur les bords
        for (const p of points) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;
        }

        // Lignes entre particules proches : plus elles sont proches, plus la ligne est visible
        const maxLink = 150;
        for (let i = 0; i < points.length; i++) {
          for (let j = i + 1; j < points.length; j++) {
            const a = points[i];
            const b = points[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < maxLink) {
              ctx.strokeStyle = `rgba(${CYAN}, ${0.3 * (1 - dist / maxLink)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }

        // Lignes vers le curseur
        if (mouse.x !== null) {
          const reach = 180;
          for (const p of points) {
            const dist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
            if (dist < reach) {
              ctx.strokeStyle = `rgba(${GREEN}, ${0.6 * (1 - dist / reach)})`;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(mouse.x, mouse.y);
              ctx.stroke();
            }
          }
        }

        // Points
        ctx.fillStyle = `rgba(${CYAN}, 0.85)`;
        for (const p of points) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    };
  };

  // Scène 2 : vagues fluides qui défilent
  const wavesScene = (canvas, ctx) => {
    let size = { width: 0, height: 0 };

    return {
      resize() {
        size = fitCanvas(canvas, ctx);
      },

      draw(time = 0) {
        const { width, height } = size;
        const t = time * 0.001; // temps en secondes
        ctx.clearRect(0, 0, width, height);

        for (let layer = 0; layer < 4; layer++) {
          const color = layer % 2 === 0 ? CYAN : GREEN;
          const amplitude = 22 + layer * 12;
          const baseY = height * (0.3 + layer * 0.14);

          ctx.beginPath();
          for (let x = 0; x <= width; x += 6) {
            const y =
              baseY +
              Math.sin(x * 0.006 + t * (0.6 + layer * 0.2) + layer) * amplitude +
              Math.sin(x * 0.015 - t * 0.5) * amplitude * 0.3;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(${color}, ${0.25 + layer * 0.12})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      },
    };
  };

  // Lance une scène sur un canvas et gère l'animation
  const run = (canvas, createScene) => {
    const ctx = canvas.getContext("2d");
    const scene = createScene(canvas, ctx);
    let frame = null;

    const loop = (time) => {
      scene.draw(time);
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!reduceMotion && frame === null) {
        frame = requestAnimationFrame(loop);
      }
    };

    const stop = () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
    };

    scene.resize();
    scene.draw(0);
    let lastWidth = canvas.clientWidth;

    // On ne recalcule que si la largeur change (évite les sauts sur mobile)
    window.addEventListener("resize", () => {
      if (canvas.clientWidth === lastWidth) return;
      lastWidth = canvas.clientWidth;
      scene.resize();
      if (reduceMotion) scene.draw(0);
    });

    // L'animation ne tourne que lorsque le canvas est visible à l'écran
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        start();
      } else {
        stop();
      }
    }).observe(canvas);
  };

  document.addEventListener("DOMContentLoaded", () => {
    const network = document.querySelector('canvas[data-art="network"]');
    const waves = document.querySelector('canvas[data-art="waves"]');

    if (network) run(network, networkScene);
    if (waves) run(waves, wavesScene);
  });
})();

// ===================================================================
// Partie B : interactions de la page
// ===================================================================
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.getElementById("install-app")?.removeAttribute("hidden");
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  document.getElementById("install-app")?.setAttribute("hidden", "");
});

document.addEventListener("DOMContentLoaded", () => {
  // Si l'utilisateur demande moins d'animations, on désactive les effets décoratifs
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 0. Installation et fonctionnement hors ligne
  const installButton = document.getElementById("install-app");

  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;

      await deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
      installButton.setAttribute("hidden", "");
    });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.error("L’enregistrement du mode hors ligne a échoué.", error);
    });
  }

  // 1. Menu mobile
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("menu");

  if (toggle && menu) {
    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      document.querySelector(".site-header")?.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    };

    toggle.addEventListener("click", () => {
      setMenu(!menu.classList.contains("is-open"));
    });

    // Le menu se referme après un clic sur un lien
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    // La touche Échap ferme le menu
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });

    // Un clic hors du menu referme également la navigation mobile
    document.addEventListener("click", (event) => {
      if (!menu.classList.contains("is-open")) return;
      if (!event.target.closest(".nav")) setMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 768) setMenu(false);
    });
  }

  // 2. Terminal : les lignes s'écrivent une à une
  const terminalLines = Array.from(document.querySelectorAll(".typed"));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const typeLines = async (texts) => {
    for (let i = 0; i < terminalLines.length; i++) {
      const line = terminalLines[i];
      line.classList.add("typing");
      for (const char of texts[i]) {
        line.textContent += char;
        await sleep(35);
      }
      line.classList.remove("typing");
      await sleep(250);
    }
  };

  if (!reduceMotion && terminalLines.length > 0) {
    // On vide les lignes avant d'écrire, pour éviter un clignotement
    const texts = terminalLines.map((line) => line.textContent);
    terminalLines.forEach((line) => {
      line.textContent = "";
    });
    typeLines(texts);
  }

  // 3. Apparition des sections au défilement
  if (!reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js");

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
  }

  // 4. Lien de navigation actif selon la section visible
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    document.querySelectorAll("main section[id]").forEach((section) => {
      sectionObserver.observe(section);
    });
  }

  // 5. Filtre des projets
  const filterButtons = document.querySelectorAll(".filter");
  const projectCards = document.querySelectorAll(".project-card");
  const filterStatus = document.getElementById("filter-status");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.dataset.filter;

      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });

      projectCards.forEach((card) => {
        const visible = selected === "all" || card.dataset.category === selected;
        card.classList.toggle("is-hidden", !visible);
      });

      if (filterStatus) {
        const visibleCount = Array.from(projectCards).filter((card) => {
          return selected === "all" || card.dataset.category === selected;
        }).length;
        const label = button.textContent.trim();
        filterStatus.textContent = `${visibleCount} projet${visibleCount > 1 ? "s" : ""} affiché${visibleCount > 1 ? "s" : ""} — filtre ${label}.`;
      }
    });
  });

  // 6. Copie de l'adresse email
  const copyButton = document.getElementById("copy-email");
  const copyStatus = document.getElementById("copy-status");

  if (copyButton && copyStatus) {
    let copyTimer = null;

    copyButton.addEventListener("click", async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
        await navigator.clipboard.writeText(copyButton.dataset.email);
        copyStatus.textContent = "Adresse copiée.";
      } catch (error) {
        const fallback = document.createElement("textarea");
        fallback.value = copyButton.dataset.email;
        fallback.setAttribute("readonly", "");
        fallback.style.position = "fixed";
        fallback.style.opacity = "0";
        document.body.appendChild(fallback);
        fallback.select();

        let copied = false;
        try {
          copied = document.execCommand("copy");
        } catch (fallbackError) {
          copied = false;
        }
        fallback.remove();

        copyStatus.textContent = copied
          ? "Adresse copiée."
          : "Sélectionne ou copie l'adresse email affichée.";
      }

      // Le message disparaît 3 secondes après le dernier clic
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyStatus.textContent = "";
      }, 3000);
    });
  }

  // 7. Bouton « retour en haut »
  const backToTop = document.getElementById("back-to-top");

  if (backToTop) {
    const updateBackToTop = () => {
      backToTop.classList.toggle("is-visible", window.scrollY > 500);
    };

    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });

    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  // 8. Texte explicite sur les blocs détails
  document.querySelectorAll(".project-content, .course-content").forEach((details) => {
    const summary = details.querySelector("summary");
    if (!summary) return;

    const closedText = summary.textContent.trim();
    const updateSummary = () => {
      summary.textContent = details.open
        ? "Masquer les détails"
        : closedText;
    };

    updateSummary();
    details.addEventListener("toggle", updateSummary);
  });

  // 9. Métadonnées de présentation des formations
  const courseMetadata = {
    "Python": ["Débutant", "6 semaines"],
    "JavaScript": ["Débutant", "6 semaines"],
    "HTML et CSS": ["Débutant", "5 semaines"],
    "MySQL": ["Débutant", "5 semaines"],
    "Intelligence artificielle": ["Débutant", "8 semaines"],
    "Programmation professionnelle": ["Débutant à intermédiaire", "10 semaines"],
    "Maîtrise de Claude": ["Débutant", "4 semaines"],
    "Maîtrise de ChatGPT": ["Débutant", "4 semaines"],
    "Cybersécurité fondamentale": ["Débutant", "8 semaines"]
  };

  document.querySelectorAll(".course-card").forEach((card) => {
    const title = card.querySelector("h3")?.textContent.trim();
    const metadata = courseMetadata[title];

    if (!metadata || card.querySelector(".course-meta")) return;

    const meta = document.createElement("div");
    meta.className = "course-meta";

    metadata.forEach((value) => {
      const badge = document.createElement("span");
      badge.textContent = value;
      meta.appendChild(badge);
    });

    card.querySelector(".course-lead")?.after(meta);
  });

  // 9. Année courante dans le pied de page
  const yearElement = document.getElementById("year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
});