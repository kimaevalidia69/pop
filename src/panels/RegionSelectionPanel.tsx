import { useState } from 'react';
import { Div, Text, Caption, Spacing, Input, Button, Spinner } from '@vkontakte/vkui';
import { REGION_SHORT } from '../lib/regions';
import { createRegion, deleteRegion, updateRegion } from '../lib/api';

type Props = {
  regions: string[];
  onSelect: (region: string) => void;
  onRegionAdded: (name: string) => void;
  onRegionDeleted?: (name: string) => void;
  onRegionRenamed?: (oldName: string, newName: string) => void;
  isAdmin?: boolean;
};

export function RegionSelectionPanel({
  regions,
  onSelect,
  onRegionAdded,
  onRegionDeleted,
  onRegionRenamed,
  isAdmin = false,
}: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  const handleAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (regions.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      setAddError('Такой регион уже есть');
      return;
    }
    setAdding(true);
    setAddError('');
    try {
      const name = await createRegion(trimmed);
      onRegionAdded(name);
      setNewName('');
      setShowAdd(false);
    } catch {
      setAddError('Не удалось добавить регион');
    } finally {
      setAdding(false);
    }
  };

  return (
    <Div style={{ display: 'flex', flexDirection: 'column', padding: '24px 16px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Text weight="2" style={{ fontSize: 22, marginBottom: 8, color: 'var(--vkui--color_text_primary)' }}>
          Выберите регион
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)', fontSize: 14 }}>
          Поиск попутчиков по регионам России
        </Caption>
        {isAdmin && (
          <Caption style={{ color: '#e64646', fontSize: 12, marginTop: 4, display: 'block' }}>
            Режим администратора
          </Caption>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {regions.map((region) => (
          <RegionCard
            key={region}
            region={region}
            shortName={REGION_SHORT[region as keyof typeof REGION_SHORT] ?? region}
            onClick={() => onSelect(region)}
            isAdmin={isAdmin}
            onDeleted={() => onRegionDeleted?.(region)}
            onRenamed={(newRegionName) => onRegionRenamed?.(region, newRegionName)}
          />
        ))}

        {showAdd ? (
          <div
            style={{
              background: 'var(--vkui--color_background_secondary)',
              borderRadius: 14,
              padding: '16px',
              boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
            }}
          >
            <Text weight="2" style={{ fontSize: 15, marginBottom: 10, display: 'block' }}>
              Новый регион
            </Text>
            <Input
              value={newName}
              onChange={(e) => { setNewName(e.target.value); setAddError(''); }}
              placeholder="Название региона"
              style={{ marginBottom: 8 }}
            />
            {addError && (
              <Caption style={{ color: '#e64646', display: 'block', marginBottom: 8 }}>
                {addError}
              </Caption>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                size="m"
                mode="primary"
                onClick={handleAdd}
                disabled={!newName.trim() || adding}
                before={adding ? <Spinner size="s" /> : undefined}
                style={{ flex: 1 }}
              >
                Добавить
              </Button>
              <Button
                size="m"
                mode="secondary"
                onClick={() => { setShowAdd(false); setNewName(''); setAddError(''); }}
                style={{ flex: 1 }}
              >
                Отмена
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAdd(true)}
            style={{
              width: '100%',
              padding: '14px 20px',
              borderRadius: 14,
              border: '2px dashed rgba(0,0,0,0.15)',
              cursor: 'pointer',
              background: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              transition: 'border-color 0.2s ease, background 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(0,0,0,0.04)';
              e.currentTarget.style.borderColor = 'rgba(0,0,0,0.25)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(0,0,0,0.15)';
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <Caption style={{ color: 'var(--vkui--color_text_secondary)', fontSize: 14 }}>
              Добавить регион
            </Caption>
          </button>
        )}
      </div>

      <Spacing size={32} />
    </Div>
  );
}

type RegionCardProps = {
  region: string;
  shortName: string;
  onClick: () => void;
  isAdmin: boolean;
  onDeleted: () => void;
  onRenamed: (newName: string) => void;
};

function RegionCard({ region, shortName, onClick, isAdmin, onDeleted, onRenamed }: RegionCardProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(region);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditName(region);
    setEditing(true);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const trimmed = editName.trim();
    if (!trimmed || trimmed === region) { setEditing(false); return; }
    setSaving(true);
    try {
      const saved = await updateRegion(region, trimmed);
      onRenamed(saved);
      setEditing(false);
    } catch {
      // keep open on error
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDelete(true);
  };

  const handleDeleteConfirm = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleting(true);
    try {
      await deleteRegion(region);
      onDeleted();
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleDeleteCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDelete(false);
  };

  if (editing) {
    return (
      <div style={{ background: 'var(--vkui--color_background_secondary)', borderRadius: 14, padding: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
        <Text weight="2" style={{ fontSize: 13, marginBottom: 8, display: 'block', color: 'var(--vkui--color_text_secondary)' }}>
          Переименовать регион
        </Text>
        <Input
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          style={{ marginBottom: 8 }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="m" mode="primary" onClick={handleSave} disabled={!editName.trim() || saving}
            before={saving ? <Spinner size="s" /> : undefined} style={{ flex: 1 }}>
            Сохранить
          </Button>
          <Button size="m" mode="secondary" onClick={(e) => { e.stopPropagation(); setEditing(false); }} style={{ flex: 1 }}>
            Отмена
          </Button>
        </div>
      </div>
    );
  }

  if (confirmDelete) {
    return (
      <div style={{ background: '#fff0f0', borderRadius: 14, padding: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.08)', border: '1.5px solid #ffcccc' }}>
        <Text weight="2" style={{ fontSize: 15, marginBottom: 4, display: 'block' }}>
          Удалить «{shortName}»?
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)', display: 'block', marginBottom: 12 }}>
          Это действие нельзя отменить
        </Caption>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="m" mode="primary" appearance="negative" onClick={handleDeleteConfirm}
            disabled={deleting} before={deleting ? <Spinner size="s" /> : undefined} style={{ flex: 1 }}>
            Удалить
          </Button>
          <Button size="m" mode="secondary" onClick={handleDeleteCancel} style={{ flex: 1 }}>
            Отмена
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={onClick}
        style={{
          width: '100%',
          padding: isAdmin ? '16px 84px 16px 20px' : '16px 20px',
          borderRadius: 14,
          border: 'none',
          cursor: 'pointer',
          background: 'var(--vkui--color_background_secondary)',
          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          boxSizing: 'border-box',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.12)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 2px 12px rgba(0, 0, 0, 0.08)';
        }}
      >
        <div style={{ textAlign: 'left' }}>
          <Text weight="2" style={{ fontSize: 17, color: 'var(--vkui--color_text_primary)' }}>
            {shortName}
          </Text>
          {shortName !== region && (
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {region}
            </Caption>
          )}
        </div>
        {!isAdmin && (
          <div style={{ color: 'var(--vkui--color_icon_secondary)', flexShrink: 0 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </div>
        )}
      </button>

      {isAdmin && (
        <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: 6 }}>
          <button
            onClick={handleEditClick}
            title="Переименовать"
            style={{ width: 34, height: 34, border: 'none', borderRadius: 8, background: 'rgba(38,136,235,0.15)', color: '#2688EB', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button
            onClick={handleDeleteClick}
            title="Удалить"
            style={{ width: 34, height: 34, border: 'none', borderRadius: 8, background: 'rgba(230,70,70,0.15)', color: '#e64646', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
