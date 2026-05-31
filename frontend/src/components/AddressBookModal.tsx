import { useState } from 'react';
import { Plus, Trash2, X, UserCheck, AlertCircle } from 'lucide-react';
import type { Contact } from '../types';

interface AddressBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  onAddContact: (name: string, address: string) => void;
  onDeleteContact: (name: string) => void;
}

export default function AddressBookModal({
  isOpen,
  onClose,
  contacts,
  onAddContact,
  onDeleteContact,
}: AddressBookModalProps) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName || !trimmedAddress) {
      setError('Name and address are required.');
      return;
    }

    // SS58 standard checks (Polkadot/Substrate addresses are usually 47/48 chars and start with 5)
    if (trimmedAddress.length < 47 || trimmedAddress.length > 48 || !trimmedAddress.startsWith('5')) {
      setError('Invalid SS58 address format. Should start with 5 and be 47-48 characters.');
      return;
    }

    if (contacts.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError('A contact with this name already exists.');
      return;
    }

    onAddContact(trimmedName, trimmedAddress);
    setName('');
    setAddress('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl animate-slide-up flex flex-col max-h-[500px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
          <h2 className="text-base font-bold tracking-wide text-zinc-100 flex items-center gap-2">
            <UserCheck className="text-emerald-400" size={18} />
            Address Book
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-3 mb-4">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="block text-[9px] uppercase font-bold text-zinc-500 mb-1">Contact Name</label>
              <input
                type="text"
                placeholder="e.g. Alice"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-zinc-850 bg-zinc-900 px-3 py-2 text-zinc-200 outline-none focus:border-emerald-500/50"
              />
            </div>
            <div>
              <label className="block text-[9px] uppercase font-bold text-zinc-500 mb-1">SS58 Address</label>
              <input
                type="text"
                placeholder="5GrwV..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-zinc-850 bg-zinc-900 px-3 py-2 text-zinc-200 outline-none focus:border-emerald-500/50 font-mono"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-1.5 text-[10px] text-red-400 bg-red-950/20 border border-red-900/40 p-2 rounded-lg">
              <AlertCircle size={12} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors"
          >
            <Plus size={14} />
            Add Contact
          </button>
        </form>

        {/* Contacts List */}
        <div className="flex-1 overflow-y-auto min-h-0 space-y-2 pr-1">
          <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-wider block mb-1">Saved Contacts ({contacts.length})</span>
          {contacts.length === 0 ? (
            <p className="text-center text-xs text-zinc-500 py-6">No contacts saved yet.</p>
          ) : (
            contacts.map((contact) => (
              <div
                key={contact.name}
                className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/30 border border-zinc-850 hover:border-zinc-800 transition-colors text-xs"
              >
                <div className="min-w-0 pr-2">
                  <span className="font-semibold text-zinc-200 block truncate">{contact.name}</span>
                  <span className="font-mono text-[10px] text-zinc-500 block truncate" title={contact.address}>
                    {contact.address}
                  </span>
                </div>
                <button
                  onClick={() => onDeleteContact(contact.name)}
                  className="p-1.5 rounded hover:bg-red-950/20 text-zinc-500 hover:text-red-400 transition-colors border border-transparent hover:border-red-900/30"
                  type="button"
                  aria-label={`Delete contact ${contact.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
