// Wait for DOM
document.addEventListener("DOMContentLoaded", function () {
  // Set dynamic year
  document.getElementById("year").textContent = new Date().getFullYear();

  const observerOptions = {
    root: null,
    rootMargin: "0px 0px -8% 0px", // trigger a bit before element fully in view
    threshold: 0,
  };
  const revealCallback = (entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        // If it's a skill, animate the percent and width
        if (entry.target.classList.contains("skill")) {
          const percent = entry.target.getAttribute("data-percent") || "0";
          const fill = entry.target.querySelector(".skill-fill");
          const percentLabel = entry.target.querySelector(".skill-percent");
          // Use requestAnimationFrame for smoothness
          requestAnimationFrame(() => {
            fill.style.width = percent + "%";
          });
          // animate number increment (simple)
          let current = 0;
          const target = parseInt(percent, 10);
          const step = Math.max(1, Math.floor(target / 30));
          const interval = setInterval(() => {
            current += step;
            if (current >= target) {
              current = target;
              clearInterval(interval);
            }
            percentLabel.textContent = current + "%";
          }, 20);
        }
        // If it's a project-card, ensure hover states ready (no action needed)
        // Stop observing after reveal for one-time animations
        obs.unobserve(entry.target);
      }
    });
  };

  const revealObserver = new IntersectionObserver(
    revealCallback,
    observerOptions
  );

  // Observe fade-in or slide-in elements
  document
    .querySelectorAll(
      ".fade-in, .slide-in, .project-card, .research-card, .timeline-item, .about-card"
    )
    .forEach((el) => {
      revealObserver.observe(el);
    });

  // Observe skill containers specifically
  document.querySelectorAll(".skill").forEach((el) => {
    revealObserver.observe(el);
  });

  const parallaxTarget = document.querySelector("[data-parallax]");
  const layers = document.querySelectorAll(".parallax-layer");
  if (parallaxTarget && layers.length) {
    let lastScrollY = window.scrollY;
    let ticking = false;

    function onScroll() {
      lastScrollY = window.scrollY;
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const rect = parallaxTarget.getBoundingClientRect();
          // when hero is visible, apply parallax based on viewport distance; otherwise keep stable
          const progress = Math.max(
            0,
            Math.min(1, 1 - rect.bottom / (window.innerHeight + rect.height))
          );
          // Move layers by small amounts; back moves least, front moves most
          layers.forEach((layer, i) => {
            const depth = (i + 1) * 6; // 6,12,18 px factors
            const translate = -(lastScrollY * (depth / 1400)); // subtle
            layer.style.transform = `translateY(${translate}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    // initial call
    onScroll();
  }

  /* ---------------------------
     Smooth page transitions (anchor navigation)
     - Adds small fade animation when clicking nav links that point to in-page sections
     --------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      // Normal behavior for empty or just '#' links
      if (this.getAttribute("href") === "#" || this.getAttribute("href") === "")
        return;
      const targetId = this.getAttribute("href").slice(1);
      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();

      // Add temporary animation class to body (enter transition)
      document.body.classList.remove("page-fade-enter");
      document.body.classList.add("page-fade-enter");
      // Wait a tiny bit to allow CSS to pick up the starting state
      requestAnimationFrame(() => {
        document.body.classList.add("page-fade-enter-active");
      });

      // Scroll, then remove classes after animation ends
      target.scrollIntoView({ behavior: "smooth", block: "start" });

      setTimeout(() => {
        document.body.classList.remove("page-fade-enter");
        document.body.classList.remove("page-fade-enter-active");
      }, 520);
    });
  });

  /* ---------------------------
     Contact form validation & submit handler (Google Sheets)
     --------------------------- */
  const form = document.getElementById("contactForm");
  const formAlert = document.getElementById("formAlert");

  // PASTE YOUR GOOGLE SCRIPT URL HERE
  const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwe__JUhovdfR3-k-PU_jksZaPBxF-YvoLkalkhq7sQENbVkDHOXBPs2dX-P2_8W_QKOg/exec";

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopPropagation();

      // Use Constraint Validation API
      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        formAlert.innerHTML =
          '<div class="text-danger small">Please fix the errors above.</div>';
        return;
      }

      // Disable button while "sending"
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";

      // Prepare form data
      const formData = new FormData(form);
      
      // (Validation check removed since URL is set)

      fetch(GOOGLE_SCRIPT_URL, { 
        method: 'POST',
        // Use URLSearchParams to send as x-www-form-urlencoded, avoiding CORS preflight issues
        body: new URLSearchParams(formData),
        mode: 'no-cors' // Important for Google Apps Script to allow opacity
      })
      .then(response => {
         // Google script returns JSON if success
         form.reset();
         form.classList.remove("was-validated");
         formAlert.innerHTML =
           '<div class="text-success small">Message sent successfully! I will get back to you soon.</div>';
      })
      .catch(error => {
         console.error('Error!', error.message);
         formAlert.innerHTML =
           '<div class="text-danger small">Error sending message. Please try again later.</div>';
      })
      .finally(() => {
         submitBtn.disabled = false;
         submitBtn.textContent = originalBtnText;
      });
    });
  }

  /* ---------------------------
     Accessibility & keyboard focus improvements
     --------------------------- */
  // Make sure project cards are keyboard-focusable (they have tabindex in HTML)
  document.querySelectorAll(".project-card").forEach((card) => {
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        // Jump to first action link if user presses Enter on card
        const firstLink = card.querySelector(".project-actions a");
        if (firstLink) firstLink.click();
      }
    });
  });

  /* ---------------------------
     Terminal Typing Animation
     --------------------------- */
  const terminalWindow = document.querySelector(".terminal-window");

  if (terminalWindow) {
    // Check if we should start animation when terminal enters viewport
    const runTerminalAnimation = () => {
      // Only run once
      if (terminalWindow.classList.contains("animated-done")) return;
      terminalWindow.classList.add("animated-done");

      // Get all command and output elements
      const commands = terminalWindow.querySelectorAll(
        ".terminal-command .text-info"
      );
      const outputs = terminalWindow.querySelectorAll(".terminal-output");

      // Store original text and clear it for animation
      const sequence = [];
      commands.forEach((cmd, index) => {
        sequence.push({
          type: "command",
          element: cmd,
          text: cmd.textContent.trim(),
          output: outputs[index],
        });
        cmd.textContent = ""; // Clear text
        cmd.classList.add("terminal-insertion-cursor"); // Add cursor
        if (outputs[index]) outputs[index].style.display = "none"; // Hide output
      });

      // Start the sequence
      let stepIndex = 0;

      const nextStep = () => {
        if (stepIndex >= sequence.length) return;

        const step = sequence[stepIndex];
        const text = step.text;
        let charIndex = 0;

        // Typewriter effect
        const typeChar = () => {
          if (charIndex < text.length) {
            step.element.textContent += text.charAt(charIndex);
            charIndex++;
            setTimeout(typeChar, Math.random() * 50 + 50); // Random delay 50-100ms
          } else {
            // Finished typing command
            step.element.classList.remove("terminal-insertion-cursor");

            setTimeout(() => {
              // Show output (if exists) after small delay
              if (step.output) {
                step.output.style.display = "block";
              }
              stepIndex++;
              setTimeout(nextStep, 600); // Wait before starting next command
            }, 300);
          }
        };

        // Start typing current command
        typeChar();
      };

      // Start first step after a delay
      setTimeout(nextStep, 1000);
    };
    const terminalObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runTerminalAnimation();
            terminalObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    terminalObserver.observe(terminalWindow);
  }
});
