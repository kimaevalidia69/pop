import type { ReactNode } from 'react';
import { Div, Text, Caption } from '@vkontakte/vkui';
import { Icon28CarOutline, Icon28UserOutline } from '@vkontakte/icons';

export type UserRole = 'driver' | 'passenger';

type Props = {
  onSelect: (role: UserRole) => void;
};

export function RoleSelectionPanel({ onSelect }: Props) {
  return (
    <Div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 16,
        padding: '24px 16px',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <Text weight="2" style={{ fontSize: 24, color: 'var(--vkui--color_text_primary)', marginBottom: 6 }}>
          Кто вы?
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)', fontSize: 14 }}>
          Выберите роль для поиска попутчиков
        </Caption>
      </div>

      <RoleCard
        icon={<Icon28CarOutline width={44} height={44} />}
        title="Водитель"
        subtitle="Предлагаю поездку, беру попутчиков"
        color="#2688EB"
        gradientFrom="#4D7BF3"
        gradientTo="#2688EB"
        onClick={() => onSelect('driver')}
      />

      <RoleCard
        icon={<Icon28UserOutline width={44} height={44} />}
        title="Пассажир"
        subtitle="Ищу машину, еду попутчиком"
        color="#2FA84F"
        gradientFrom="#3BB4A0"
        gradientTo="#2FA84F"
        onClick={() => onSelect('passenger')}
      />
    </Div>
  );
}

type RoleCardProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  color: string;
  gradientFrom: string;
  gradientTo: string;
  onClick: () => void;
};

function RoleCard({ icon, title, subtitle, gradientFrom, gradientTo, onClick }: RoleCardProps) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        minHeight: 140,
        padding: '28px 24px',
        borderRadius: 20,
        border: 'none',
        cursor: 'pointer',
        background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        textAlign: 'left',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 28px rgba(0, 0, 0, 0.2)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.15)';
      }}
      onTouchStart={(e) => {
        e.currentTarget.style.transform = 'scale(0.97)';
      }}
      onTouchEnd={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      {/* Background decoration */}
      <div
        style={{
          position: 'absolute',
          right: -20,
          bottom: -20,
          width: 120,
          height: 120,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: 30,
          top: -30,
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          background: 'rgba(255,255,255,0.2)',
          borderRadius: 16,
          padding: 12,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ color: '#fff' }}>{icon}</div>
      </div>

      <div style={{ flex: 1 }}>
        <Text
          weight="2"
          style={{ fontSize: 22, color: '#fff', display: 'block', marginBottom: 6 }}
        >
          {title}
        </Text>
        <Caption style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 1.4 }}>
          {subtitle}
        </Caption>
      </div>

      <div style={{ color: 'rgba(255,255,255,0.7)', flexShrink: 0 }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </button>
  );
}
