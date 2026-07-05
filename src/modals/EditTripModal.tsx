import { useState, useEffect } from 'react';
import {
  ModalRoot,
  ModalPage,
  ModalPageHeader,
  Group,
  FormItem,
  Input,
  Textarea,
  Button,
  Div,
  Spacing,
  FormLayoutGroup,
  PanelHeaderClose,
} from '@vkontakte/vkui';
import { Icon24CheckCircleOutline } from '@vkontakte/icons';
import type { Trip, TripUpdate } from '../lib/supabase';
import { updateTrip } from '../lib/api';

type Props = {
  trip: Trip | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (trip: Trip) => void;
  onError: (msg: string) => void;
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function EditTripModal({ trip, isOpen, onClose, onSaved, onError }: Props) {
  const [tripDate, setTripDate] = useState('');
  const [tripTime, setTripTime] = useState('');
  const [seats, setSeats] = useState('1');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!trip) return;
    setTripDate(trip.trip_date);
    setTripTime(trip.trip_time);
    setSeats(String(trip.seats));
    setPrice(trip.price ?? '');
    setDescription(trip.description ?? '');
  }, [trip]);

  if (!trip) return null;

  const isDriver = trip.trip_type === 'driver';

  const handleSave = async () => {
    setSaving(true);
    try {
      const patch: TripUpdate = {
        trip_date: tripDate,
        trip_time: tripTime,
        seats: parseInt(seats, 10) || trip.seats,
        description: description.trim() || null,
      };
      if (isDriver) {
        patch.price = price.trim() || null;
      }
      const updated = await updateTrip(trip.id, patch);
      onSaved(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось сохранить изменения';
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalRoot activeModal={isOpen ? 'trip-edit' : null} onClose={onClose}>
      <ModalPage
        id="trip-edit"
        onClose={onClose}
        header={
          <ModalPageHeader before={<PanelHeaderClose onClick={onClose} />}>
            {isDriver ? 'Редактировать поездку' : 'Редактировать заявку'}
          </ModalPageHeader>
        }
      >
        <Group>
          <FormItem top="Маршрут">
            <Input value={`${trip.from_city} → ${trip.to_city}`} disabled />
          </FormItem>

          <FormItem top="Дата поездки">
            <div className="date-time-input-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <input
                type="date"
                value={tripDate}
                min={todayISO()}
                onChange={(e) => setTripDate(e.target.value)}
              />
            </div>
          </FormItem>

          <FormItem top="Время отправления">
            <div className="date-time-input-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <input
                type="time"
                value={tripTime}
                onChange={(e) => setTripTime(e.target.value)}
              />
            </div>
          </FormItem>

          <FormLayoutGroup mode="horizontal">
            <FormItem top={isDriver ? 'Мест' : 'Мест нужно'}>
              <Input
                type="number"
                min={1}
                max={20}
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </FormItem>
            {isDriver && (
              <FormItem top="Цена за место (₽)">
                <Input
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Напр. 500 или пусто"
                />
              </FormItem>
            )}
          </FormLayoutGroup>

          <FormItem top="Комментарий">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Маршрут, условия, дополнительные детали…"
              rows={3}
            />
          </FormItem>
        </Group>

        <Group>
          <Div>
            <Button
              size="l"
              stretched
              loading={saving}
              onClick={handleSave}
              before={<Icon24CheckCircleOutline />}
              style={{
                background: isDriver ? '#2688EB' : '#2FA84F',
                color: '#fff',
              }}
            >
              Сохранить изменения
            </Button>
          </Div>
        </Group>
        <Spacing size={24} />
      </ModalPage>
    </ModalRoot>
  );
}
