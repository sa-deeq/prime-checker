
     /**  const input = document.getElementById("n");
      const out = document.getElementById("out");

      function show(html) {
        out.innerHTML = html;
      }
      function esc(s) {
        return String(s).replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[c],
        );
      }

      const actions = {
        check: async (n) => {
          const r = await api("/api/is-prime/" + n);
          const cls = r.isPrime ? "ok" : "bad";
          return `<div class="big ${cls}">${r.isPrime ? "Prime" : "Not prime"}</div>
        <div class="meta">${r.certainty === "proven" ? "Proven" : "Probable (error chance below 1 in 10^18)"} · ${esc(r.method)}</div>`;
        },
        factor: async (n) => {
          const r = await api("/api/factorize/" + n);
          return `<div class="big">${esc(r.expression)}</div>
        <div class="meta">${r.isPrime ? "This number is prime." : r.factors.length + " distinct prime factor(s)"}</div>`;
        },
        next: async (n) =>
          `<div class="meta">Next prime after ${esc(n)}</div><div class="big">${esc((await api("/api/next-prime/" + n)).nextPrime)}</div>`,
        prev: async (n) => {
          const r = await api("/api/prev-prime/" + n);
          return `<div class="meta">Previous prime before ${esc(n)}</div><div class="big">${r.prevPrime === null ? "None" : esc(r.prevPrime)}</div>`;
        },
      };

      async function api(url) {
        const res = await fetch(url);
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Request failed");
        return body;
      }

      async function run(act) {
        const n = input.value.trim();
        if (!/^[+-]?\d+$/.test(n)) {
          show('<span class="bad">Please enter a whole number.</span>');
          return;
        }
        show('<span class="meta">Working…</span>');
        try {
          show(await actions[act](encodeURIComponent(n)));
        } catch (err) {
          show(`<span class="bad">${esc(err.message)}</span>`);
        }
      }

      document
        .querySelectorAll("button[data-act]")
        .forEach((b) => b.addEventListener("click", () => run(b.dataset.act)));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") run("check");
      });
**/



const input = document.getElementById("n");
const out = document.getElementById("out");

// Displays results on the webpage
function show(html) {
    out.innerHTML = html;
}

// Protects the webpage when displaying text from the API
function esc(s) {
    return String(s).replace(
        /[&<>"']/g,
        (c) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]
    );
}

// The four operations available in our application
const actions = {

    // 1. Check whether a number is prime
    check: async (n) => {
        const r = await api("/api/is-prime/" + n);

        const cls = r.isPrime ? "ok" : "bad";

        return `
            <div class="big ${cls}">
                ${r.isPrime ? "Prime" : "Not prime"}
            </div>

            <div class="meta">
                ${r.certainty === "proven"
                    ? "Proven"
                    : "Probable (error chance below 1 in 10^18)"
                }
                · ${esc(r.method)}
            </div>
        `;
    },

    // 2. Find the prime factors of a number
    factor: async (n) => {
        const r = await api("/api/factorize/" + n);

        return `
            <div class="big">
                ${esc(r.expression)}
            </div>

            <div class="meta">
                ${r.isPrime
                    ? "This number is prime."
                    : r.factors.length + " distinct prime factor(s)"
                }
            </div>
        `;
    },

    // 3. Find the next prime number
    next: async (n) => {
        const r = await api("/api/next-prime/" + n);

        return `
            <div class="meta">
                Next prime after ${esc(n)}
            </div>

            <div class="big">
                ${esc(r.nextPrime)}
            </div>
        `;
    },

    // 4. Find the previous prime number
    prev: async (n) => {
        const r = await api("/api/prev-prime/" + n);

        return `
            <div class="meta">
                Previous prime before ${esc(n)}
            </div>

            <div class="big">
                ${r.prevPrime === null
                    ? "None"
                    : esc(r.prevPrime)
                }
            </div>
        `;
    }
};


// Communicates with the backend API
async function api(url) {

    const res = await fetch(url);

    const body = await res.json();

    if (!res.ok) {
        throw new Error(body.error || "Request failed");
    }

    return body;
}


// Handles the user's selected operation
async function run(act) {

    const n = input.value.trim();

    // Validate the user's input
    if (!/^[+-]?\d+$/.test(n)) {

        show(
            '<span class="bad">Please enter a whole number.</span>'
        );

        return;
    }

    show('<span class="meta">Working...</span>');

    try {

        const result = await actions[act](
            encodeURIComponent(n)
        );

        show(result);

    } catch (err) {

        show(
            `<span class="bad">${esc(err.message)}</span>`
        );
    }
}


// Connect the four buttons to their operations
document
    .querySelectorAll("button[data-act]")
    .forEach((b) => {

        b.addEventListener("click", () => {
            run(b.dataset.act);
        });

    });


// Allow users to press Enter to check a number
input.addEventListener("keydown", (e) => {

    if (e.key === "Enter") {
        run("check");
    }

});
