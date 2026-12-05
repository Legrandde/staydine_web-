import { useState } from 'react';
import { extractError } from '../../api/client';
import { deleteAccount, updateMe } from '../../api/spaces';
import type { AuthUser } from '../../types';

/** Personal information form (`PATCH /me`): name and phone only. */
export function useProfileForm(user: AuthUser, onUserUpdate: (user: AuthUser) => void) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const dirty = name.trim() !== user.name || phone.trim() !== (user.phone ?? '');
  const canSave = dirty && name.trim().length >= 2 && !saving;

  const edit = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setSaved(false);
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setError('');
    try {
      const { user: fresh } = await updateMe({ name: name.trim(), phone: phone.trim() || null });
      onUserUpdate(fresh);
      setSaved(true);
    } catch (err) {
      setError(extractError(err, 'Impossible d’enregistrer votre profil.'));
    } finally {
      setSaving(false);
    }
  };

  return { name, phone, setName: edit(setName), setPhone: edit(setPhone), save, saving, canSave, error, saved };
}

/** Account erasure (`DELETE /account`): password re-authentication, explicit confirmation. */
export function useDeleteAccount(onDeleted: () => Promise<void> | void) {
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = confirmed && password.length > 0 && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      await deleteAccount(password);
      await onDeleted();
    } catch (err) {
      setError(extractError(err, 'Impossible de supprimer le compte.'));
      setBusy(false);
    }
  };

  return { password, setPassword, confirmed, setConfirmed, busy, error, canSubmit, submit };
}
