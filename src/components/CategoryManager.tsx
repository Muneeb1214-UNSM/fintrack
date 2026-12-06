// Add, rename, recolour and delete expense categories or income sources.
import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import type { Category, CategoryKind } from '../types';
import { CATEGORY_COLORS } from '../lib/defaults';
import { Badge, Button, Card, CardTitle, ConfirmDialog, IconButton, PlainInput } from './ui';

export function CategoryManager({ kind, className }: { kind: CategoryKind; className?: string }) {
  const { categoriesOf, addCategory, renameCategory, deleteCategory, data } = useData();
  const [newName, setNewName] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [deleting, setDeleting] = useState<Category | null>(null);
  const cats = categoriesOf(kind);
  const noun = kind === 'income' ? 'source' : 'category';
  const usage = (id: string) => data.transactions.filter((t) => t.categoryId === id).length;

  async function add() {
    if (await addCategory(newName, kind)) setNewName('');
  }
  async function saveEdit() {
    if (editId && (await renameCategory(editId, editName, editColor))) setEditId(null);
  }

  return (
    <Card className={className}>
      <CardTitle subtitle={`${cats.length} ${kind === 'income' ? 'sources' : 'categories'}`}>{kind === 'income' ? 'Income sources' : 'Categories'}</CardTitle>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <PlainInput placeholder={`New ${noun}…`} value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} aria-label={`New ${noun} name`} />
        <Button type="submit" icon={Plus} disabled={!newName.trim()} aria-label={`Add ${noun}`} className="shrink-0 px-3" />
      </form>
      <ul className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
        {cats.map((c) => (
          <li key={c.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            {editId === c.id ? (
              <div className="w-full space-y-2 py-1">
                <div className="flex gap-1">
                  <PlainInput value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={40} autoFocus className="py-1" aria-label="Name" />
                  <IconButton icon={Check} label="Save" onClick={saveEdit} />
                  <IconButton icon={X} label="Cancel" onClick={() => setEditId(null)} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      aria-label={`Colour ${col}`}
                      onClick={() => setEditColor(col)}
                      className={`h-5 w-5 rounded-full ring-offset-2 dark:ring-offset-slate-900 ${editColor === col ? 'ring-2 ring-slate-400' : ''}`}
                      style={{ background: col }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                <span className="flex-1 truncate text-sm">{c.name}</span>
                {!c.isDefault && <Badge>Custom</Badge>}
                <span className="text-xs text-slate-400">{usage(c.id) || ''}</span>
                <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <IconButton
                    icon={Pencil}
                    label={`Edit ${c.name}`}
                    className="p-1"
                    onClick={() => {
                      setEditId(c.id);
                      setEditName(c.name);
                      setEditColor(c.color);
                    }}
                  />
                  <IconButton icon={Trash2} label={`Delete ${c.name}`} className="p-1 hover:text-red-600" onClick={() => setDeleting(c)} />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${noun}?`}
        message={
          deleting && (
            <>
              Delete <strong>{deleting.name}</strong>? {usage(deleting.id) > 0
                ? `It is used by ${usage(deleting.id)} transaction(s), so it can't be deleted until those are moved or removed.`
                : 'It is not used by any transaction.'}
            </>
          )
        }
        onCancel={() => setDeleting(null)}
        confirmLabel={deleting && usage(deleting.id) > 0 ? 'OK' : 'Delete'}
        danger={!(deleting && usage(deleting.id) > 0)}
        onConfirm={async () => {
          if (deleting && usage(deleting.id) === 0) await deleteCategory(deleting.id);
          setDeleting(null);
        }}
      />
    </Card>
  );
}
