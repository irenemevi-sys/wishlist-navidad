"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";

type AdminItem = {
  id: string;
  name: string;
  price: string;
  claimerName: string | null;
  claimedAt: string | null;
};

type AdminPayload = {
  total: number;
  claimed: number;
  free: number;
  items: AdminItem[];
};

function formatWhen(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
}

export function AdminPanel() {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loadError, setLoadError] = useState("");
  const [pending, setPending] = useState<AdminItem | null>(null);
  const [releasing, setReleasing] = useState(false);

  async function loadClaims() {
    const response = await fetch("/api/admin/claims", { cache: "no-store" });
    if (response.status === 401) {
      setData(null);
      return false;
    }
    if (!response.ok) throw new Error("load");
    setData((await response.json()) as AdminPayload);
    return true;
  }

  useEffect(() => {
    let ignore = false;
    loadClaims().catch(() => {
      if (!ignore) setLoadError("No se ha podido abrir el panel.");
    });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pending && !dialog.open) dialog.showModal();
    if (!pending && dialog.open) dialog.close();
  }, [pending]);

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password) {
      setLoginError("Escribe la clave de acceso.");
      return;
    }
    setLoginError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (response.status === 401) {
      setLoginError("Clave incorrecta.");
      return;
    }
    if (!response.ok) {
      setLoginError("No se ha podido entrar. Inténtalo de nuevo.");
      return;
    }
    setPassword("");
    try {
      await loadClaims();
    } catch {
      setLoadError("No se ha podido abrir el panel.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setData(null);
    setPending(null);
  }

  async function confirmRelease() {
    if (!pending || releasing) return;
    setReleasing(true);
    try {
      const response = await fetch(`/api/admin/claims/${encodeURIComponent(pending.id)}`, {
        method: "DELETE",
      });
      if (response.status === 401) {
        setData(null);
        setPending(null);
        return;
      }
      if (!response.ok) {
        setLoadError("No se ha podido liberar el regalo.");
        return;
      }
      setPending(null);
      await loadClaims();
    } catch {
      setLoadError("No se ha podido liberar el regalo.");
    } finally {
      setReleasing(false);
    }
  }

  if (!data) {
    return (
      <main className="gate" data-screen="admin-login">
        <section className="gate-card">
          <p className="mark" aria-hidden="true">
            ✦
          </p>
          <h1>Panel privado</h1>
          <p className="lede">Solo para ver quién ha elegido cada regalo.</p>
          <form onSubmit={submitPassword}>
            <div className="field">
              <label htmlFor="clave">Clave de acceso</label>
              <input
                id="clave"
                name="clave"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (loginError) setLoginError("");
                }}
              />
              {loginError ? (
                <p className="form-error" role="alert">
                  {loginError}
                </p>
              ) : null}
            </div>
            <button className="primary" type="submit">
              Entrar
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="wrap" data-screen="admin">
      <header className="top">
        <p className="eyebrow">Privado</p>
        <h1>Panel privado</h1>
        <p className="summary">
          {data.total} regalos · {data.claimed} {data.claimed === 1 ? "elegido" : "elegidos"} · {data.free}{" "}
          {data.free === 1 ? "libre" : "libres"}
        </p>
        <button type="button" className="text-button" onClick={() => void logout()}>
          Cerrar sesión
        </button>
        {loadError ? (
          <p className="form-error" role="alert">
            {loadError}
          </p>
        ) : null}
      </header>
      <ul className="admin-list">
        {data.items.map((item) => {
          const when = formatWhen(item.claimedAt);
          return (
            <li className="card" key={item.id} data-product-id={item.id} data-claimed={item.claimerName ? "yes" : "no"}>
              <h2>{item.name}</h2>
              <p className="price">{item.price}</p>
              {item.claimerName ? (
                <p className="badge mine">
                  Elegido por {item.claimerName}
                  {when ? <span className="when">{when}</span> : null}
                </p>
              ) : (
                <p className="badge free">Libre</p>
              )}
              {item.claimerName ? (
                <button type="button" className="secondary release" onClick={() => setPending(item)}>
                  Liberar
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (releasing) event.preventDefault();
        }}
        onClose={() => {
          if (!releasing) setPending(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !releasing) setPending(null);
        }}
      >
        {pending ? (
          <form
            className="modal-card"
            onSubmit={(event) => {
              event.preventDefault();
              void confirmRelease();
            }}
          >
            <p className="eyebrow">Liberar regalo</p>
            <h2 id={titleId}>¿Confirmas que quieres liberar {pending.name}?</h2>
            <p className="lede">Volverá a estar libre para que otra persona lo elija.</p>
            <div className="modal-actions">
              <button type="button" className="secondary" disabled={releasing} onClick={() => setPending(null)}>
                Cancelar
              </button>
              <button type="submit" className="primary" disabled={releasing}>
                {releasing ? "Liberando…" : "Liberar"}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </main>
  );
}
