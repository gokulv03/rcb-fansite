"use client";

import { useEffect, useState } from "react";
import { crore, left, ROLES, type Player, type Role, type Squad, type Status } from "@/lib/squad";
import e from "./SquadEditor.module.css";

const STORE = "rcb-squad-key";
const LABEL: Record<Status, string> = { retained: "Retained", bought: "Bought", released: "Released" };

/** A private page for auction day: sign a player in a few taps, and the site has them seconds later. */
export default function SquadEditor({ first, storedIn }: { first: Squad; storedIn: "database" | "file" }) {
  const [squad, setSquad] = useState(first);
  const [key, setKey] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("Batter");
  const [price, setPrice] = useState("");
  const [overseas, setOverseas] = useState(false);

  useEffect(() => setKey(sessionStorage.getItem(STORE) ?? ""), []);

  const save = async (next: Squad, said: string) => {
    if (!key) return setNote({ ok: false, text: "Enter the key first." });
    setBusy(true);
    try {
      const r = await fetch("/api/squad", { method: "PUT", headers: { "content-type": "application/json", "x-squad-key": key }, body: JSON.stringify(next) });
      const body = await r.json();
      if (!r.ok) return setNote({ ok: false, text: body.error ?? "Could not save." });
      sessionStorage.setItem(STORE, key);
      setSquad(body);
      setNote({ ok: true, text: said });
    } catch {
      setNote({ ok: false, text: "Could not reach the site. Nothing was saved." });
    } finally {
      setBusy(false);
    }
  };

  const change = (who: string, patch: Partial<Player>, said: string) =>
    save({ ...squad, players: squad.players.map((p) => (p.name === who ? { ...p, ...patch } : p)) }, said);

  const sign = (ev: React.FormEvent) => {
    ev.preventDefault();
    const n = name.trim();
    const cr = Number(price);
    if (!n) return setNote({ ok: false, text: "Who did RCB buy?" });
    if (price === "" || !(cr >= 0)) return setNote({ ok: false, text: "Enter the price in crore, for example 2.4" });
    const was = squad.players.find((p) => p.name.toLowerCase() === n.toLowerCase());
    const player: Player = { name: was?.name ?? n, role, overseas, status: "bought", price: cr, at: new Date().toISOString() };
    const players = was ? squad.players.map((p) => (p === was ? player : p)) : [...squad.players, player];
    save({ ...squad, players }, `${player.name} signed for ${crore(cr)}. The site shows it within 20 seconds.`).then(() => {
      setName("");
      setPrice("");
      setOverseas(false);
    });
  };

  const rest = left(squad);
  const groups: Status[] = ["bought", "retained", "released"];

  return (
    <main className={e.page}>
      <header className={e.head}>
        <p>Private: not linked from the site · saved to the {storedIn === "database" ? "database" : "file on this computer"}</p>
        <h1>Update the squad</h1>
        <label className={e.key}>
          Key
          <input type="password" autoComplete="off" value={key} onChange={(ev) => setKey(ev.target.value)} placeholder="SQUAD_KEY from .env.local" />
        </label>
      </header>

      <section className={e.sum} aria-live="polite">
        <div>
          <b>{crore(rest.purse)}</b>
          <span>left of {crore(squad.auction.purse)}</span>
        </div>
        <div>
          <b>{rest.slots}</b>
          <span>places open</span>
        </div>
        <div>
          <b>{rest.overseas}</b>
          <span>overseas open</span>
        </div>
        <div>
          <b>{squad.players.filter((p) => p.status !== "released").length}</b>
          <span>in the squad</span>
        </div>
      </section>

      <form className={e.sign} onSubmit={sign}>
        <h2>RCB bought</h2>
        <input aria-label="Player name" placeholder="Player name" value={name} onChange={(ev) => setName(ev.target.value)} />
        <select aria-label="Role" value={role} onChange={(ev) => setRole(ev.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <input aria-label="Price in crore" inputMode="decimal" placeholder="Price, crore" value={price} onChange={(ev) => setPrice(ev.target.value)} />
        <label className={e.check}>
          <input type="checkbox" checked={overseas} onChange={(ev) => setOverseas(ev.target.checked)} /> Overseas
        </label>
        <button disabled={busy}>Sign</button>
      </form>

      {note && <p className={note.ok ? e.ok : e.bad}>{note.text}</p>}

      {groups.map((g) => {
        const list = squad.players.filter((p) => p.status === g);
        if (!list.length) return null;
        return (
          <section key={g} className={e.group}>
            <h2>
              {LABEL[g]} <small>{list.length}</small>
            </h2>
            <ul>
              {list.map((p) => (
                <li key={p.name}>
                  <div>
                    <strong>{p.name}</strong>
                    <span>
                      {p.role}
                      {p.overseas ? ", overseas" : ""}
                      {p.captain ? ", captain" : ""}
                      {p.price !== undefined ? `, ${crore(p.price)}` : ""}
                    </span>
                  </div>
                  <div className={e.acts}>
                    {g !== "retained" && (
                      <button disabled={busy} onClick={() => change(p.name, { status: "retained", price: undefined, at: undefined }, `${p.name} is retained.`)}>
                        Retain
                      </button>
                    )}
                    {g !== "released" && (
                      <button disabled={busy} onClick={() => change(p.name, { status: "released", captain: false }, `${p.name} is released.`)}>
                        {g === "bought" ? "Undo signing" : "Release"}
                      </button>
                    )}
                    {g !== "released" && !p.captain && (
                      <button
                        disabled={busy}
                        onClick={() => save({ ...squad, players: squad.players.map((q) => ({ ...q, captain: q.name === p.name })) }, `${p.name} is captain.`)}
                      >
                        Make captain
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
