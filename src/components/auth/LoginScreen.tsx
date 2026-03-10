import { useMemo, useState, type KeyboardEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Shield, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/contexts/AuthContext';

interface LoginScreenProps {
  onSubmit: (name: string, role: UserRole) => void;
}

export function LoginScreen({ onSubmit }: LoginScreenProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('Global Admin');
  const [error, setError] = useState('');

  const normalizedName = useMemo(() => name.trim().replace(/\s+/g, ' '), [name]);

  const handleSubmit = () => {
    if (normalizedName.split(' ').length < 2) {
      setError('Bitte Vor- und Nachname eingeben.');
      return;
    }
    setError('');
    onSubmit(normalizedName, role);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
      <Card className="w-full max-w-sm mx-4 shadow-xl border-border bg-card">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-2 flex items-center justify-center">
            <img
              src="./assets/osk-logo.svg"
              alt="OSK Logo"
              className="h-14 w-auto object-contain"
            />
          </div>
          <CardTitle className="text-base font-semibold tracking-widest uppercase text-muted-foreground mt-1">
            Forecast Analyse
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-2">Willkommen! Bitte registriere dich.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            type="text"
            placeholder="Vor- und Nachname"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="bg-background"
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Rolle</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('Global Admin')}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-all',
                  role === 'Global Admin'
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                )}
              >
                <Shield className="w-5 h-5" />
                Global Admin
              </button>
              <button
                type="button"
                onClick={() => setRole('Team Lead')}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-all',
                  role === 'Team Lead'
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                )}
              >
                <Users className="w-5 h-5" />
                Team Lead
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground/70 text-center">
              {role === 'Team Lead'
                ? 'Kein Import/Export, Finanzdaten der Teammitglieder ausgeblendet.'
                : 'Voller Zugriff auf alle Funktionen.'}
            </p>
          </div>

          {error && (
            <p className="text-sm text-destructive text-center">{error}</p>
          )}

          <Button
            onClick={handleSubmit}
            disabled={!normalizedName}
            className="w-full"
          >
            Loslegen
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
