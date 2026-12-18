"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { normalizeName } from "@/lib/names";

const STORAGE_KEY = "wishlist-navidad-nombre";

type ItemState = "available" | "mine" | "taken";

type Item = {
  id: string;
  name: string;
  price: string;
  url: string;
  state: ItemState;
};

function readStoredName(): string | null {
  try {
    return normalizeName(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function summaryText(items: Item[]): string {
  const left = items.filter((item) => item.state === "available").length;
  const mine = items.filter((item) => item.state === "mine").length;
  const mineLabel = mine === 1 ? "1 regalo" : `${mine} regalos`;
  const leftLabel = left === 1 ? "queda 1 regalo" : `quedan ${left} regalos`;
  if (left === 0 && mine === 0) return "Ya se han elegido todos los regalos.";
  if (left === 0) return `Has elegido ${mineLabel}. No quedan más regalos libres.`;
  if (mine === 0) return left === 1 ? "Queda 1 regalo por elegir." : `Quedan ${left} regalos por elegir.`;
  return `Has elegido ${mineLabel} · ${leftLabel} por elegir.`;
}

function PriceTag({ price }: { price: string }) {
  const match = /^(.*?)(\s*\(.*\))$/.exec(price);
  if (!match) return <p className="price">{price}</p>;
  return (
    <p className="price">
      {match[1]} <span className="was">{match[2].trim()}</span>
    </p>
  );
}

function CheckIcon() {
  return (
    <svg className="badge-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="#f8c4d8" />
      <path
        d="M5.6 10.3 8.5 13.1 14.4 7"
        fill="none"
        stroke="#8f2454"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="badge-icon" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="4.2" y="8.5" width="11.6" height="8" rx="1.6" fill="#a15a78" />
      <path d="M7 8.6V6.8a3 3 0 0 1 6 0v1.8" fill="none" stroke="#a15a78" strokeWidth="1.6" />
    </svg>
  );
}

export function WishlistApp() {
  const titleId = useId();
  const [phase, setPhase] = useState<"welcome" | "list">("welcome");
  const [draft, setDraft] = useState("");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [pending, setPending] = useState<Item | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const saved = readStoredName();
    if (!saved) return;
    setDraft(saved);
    setName(saved);
    setPhase("list");
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pending && !dialog.open) dialog.showModal();
    if (!pending && dialog.open) dialog.close();
  }, [pending]);

  useEffect(() => {
    if (phase !== "list" || !name) return;
    const controller = new AbortController();
    setItems([]);
    setLoading(true);
    setLoadError("");
    fetch(`/api/items?name=${encodeURIComponent(name)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("load");
        const data = (await response.json()) as { items?: Item[] };
        if (!Array.isArray(data.items)) throw new Error("load");
        setItems(data.items);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError("No se ha podido cargar la lista.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [phase, name, reloadKey]);

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = normalizeName(draft);
    if (!next) {
      setNameError(
        draft.trim()
          ? "Ese nombre no es válido. Usa letras, espacios o guiones."
          : "Escribe tu nombre para continuar.",
      );
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode can block storage; the name still works for this visit.
    }
    setName(next);
    setDraft(next);
    setNameError("");
    setBanner("");
    setPhase("list");
  }

  async function refresh() {
    const response = await fetch(`/api/items?name=${encodeURIComponent(name)}`, {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("load");
    const data = (await response.json()) as { items?: Item[] };
    if (!Array.isArray(data.items)) throw new Error("load");
    setItems(data.items);
  }

  async function confirmClaim() {
    if (!pending || saving) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/items/${encodeURIComponent(pending.id)}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (response.status === 409) {
        setPending(null);
        setBanner("Ese regalo acaba de ser elegido por otra persona.");
        try {
          await refresh();
        } catch {
          setLoadError("No se ha podido cargar la lista.");
        }
        return;
      }
      if (!response.ok) {
        setBanner("No se ha podido guardar. Inténtalo de nuevo.");
        return;
      }
      const chosenId = pending.id;
      setItems((current) =>
        current.map((item) => (item.id === chosenId ? { ...item, state: "mine" } : item)),
      );
      setPending(null);
      setBanner("Has elegido ese regalo.");
      try {
        await refresh();
      } catch {
        setLoadError("No se ha podido cargar la lista.");
      }
    } catch {
      setBanner("No se ha podido guardar. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  if (phase === "welcome") {
    return (
      <main className="gate" data-screen="welcome">
        <a className="skip" href="#nombre">
          Saltar al contenido
        </a>
        <section className="gate-card">
          <p className="mark" aria-hidden="true">
            ✦
          </p>
          <h1>My Wishlist!</h1>
          <p className="lede">Choose the gift you prefer. Only one person can choose each item.</p>
          <form onSubmit={submitName}>
            <div className="field">
              <label htmlFor="nombre">¿Cómo te llamas?</label>
              <input
                id="nombre"
                name="nombre"
                value={draft}
                autoFocus
                autoComplete="given-name"
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                maxLength={40}
                enterKeyHint="done"
                placeholder="Tu nombre"
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? "nombre-error" : "nombre-ayuda"}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (nameError) setNameError("");
                }}
              />
              <p id="nombre-ayuda" className="hint">
                Lo usamos para saber qué regalos has elegido.
              </p>
              {nameError ? (
                <p id="nombre-error" className="form-error" role="alert">
                  {nameError}
                </p>
              ) : null}
            </div>
            <button className="primary" type="submit">
              Ver la wishlist
            </button>
          </form>
        </section>
      </main>
    );
  }

  const mineName = name;

  return (
    <main className="wrap" data-screen="list" id="contenido">
      <a className="skip" href="#lista">
        Saltar al contenido
      </a>
      <header className="top">
        <p className="eyebrow">Navidad</p>
        <h1>My Wishlist!</h1>
        <p className="lede">Choose the gift you prefer. Only one person can choose each item.</p>
        <p className="hello">
          <span>
            Hola, <strong>{mineName}</strong>
          </span>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setPhase("welcome");
              setBanner("");
            }}
          >
            Cambiar nombre
          </button>
        </p>
        <p className="summary">
          {loading && items.length === 0
            ? "Cargando los regalos…"
            : items.length > 0
              ? summaryText(items)
              : "19 regalos por elegir."}
        </p>
        {banner ? (
          <p className="banner" role="status">
            {banner}
          </p>
        ) : null}
        {loadError ? (
          <p className="form-error" role="alert">
            {loadError}{" "}
            <button type="button" className="text-button" onClick={() => setReloadKey((value) => value + 1)}>
              Reintentar
            </button>
          </p>
        ) : null}
      </header>

      {loading && items.length === 0 ? (
        <div className="grid" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="card skeleton" key={index} />
          ))}
        </div>
      ) : (
        <ul className="grid" id="lista" aria-busy={loading}>
          {items.map((item) => {
            const href = item.url.startsWith("https://") ? item.url : undefined;
            const mine = item.state === "mine";
            const taken = item.state === "taken";
            return (
              <li className="card" data-state={item.state} data-product-id={item.id} key={item.id}>
                <h2>{item.name}</h2>
                <PriceTag price={item.price} />
                {mine ? (
                  <p className="badge mine">
                    <CheckIcon />
                    Elegido por ti ({mineName})
                  </p>
                ) : null}
                {taken ? (
                  <p className="badge taken">
                    <LockIcon />
                    Ya seleccionado por alguien
                  </p>
                ) : null}
                <div className="actions">
                  {href ? (
                    <a
                      className="view"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver producto: ${item.name}. Se abre en una pestaña nueva.`}
                    >
                      Ver producto
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="claim"
                    disabled={item.state !== "available"}
                    onClick={() => {
                      setBanner("");
                      setPending(item);
                    }}
                  >
                    {item.state === "available"
                      ? "Elegir este regalo"
                      : mine
                        ? "Elegido"
                        : "No disponible"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <footer className="foot">Gracias por elegir con cariño.</footer>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby={titleId}
        onClose={() => {
          if (!saving) setPending(null);
        }}
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !saving) setPending(null);
        }}
      >
        {pending ? (
          <form
            className="modal-card"
            onSubmit={(event) => {
              event.preventDefault();
              void confirmClaim();
            }}
          >
            <p className="eyebrow">Confirmar regalo</p>
            <h2 id={titleId}>
              ¿Confirmas que quieres regalar <strong>{pending.name}</strong>?
            </h2>
            <PriceTag price={pending.price} />
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                disabled={saving}
                autoFocus
                onClick={() => setPending(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving ? "Guardando…" : "Confirmar"}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </main>
  );
}
