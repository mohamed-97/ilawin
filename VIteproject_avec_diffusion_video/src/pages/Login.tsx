import { useState } from "react";
import Field from "../components/Field";
import { IconMail, IconLock } from "../components/Icons";
import { useNavigate, useLocation } from "react-router-dom";
import { login } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    
    try {
      await login({ email, password });
      // Redirect to the original route or default to home
      const from = location.state?.from?.pathname || '/home';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur s'est produite lors de la connexion");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-zinc-900 via-amber-900/40 to-yellow-500">
      <div className="max-w-md mx-auto px-6 pt-16 pb-24 text-white">
        <div className="space-y-2 mb-8">
          <h1 className="text-5xl font-bold tracking-wide">iLawinn</h1>
          <p className="text-white/90 text-lg">Bienvenue à nouveau</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="bg-red-500/20 border border-red-500 text-white p-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          <Field 
            icon={<IconMail />} 
            placeholder="Email" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Field 
            icon={<IconLock />} 
            placeholder="Mot de passe" 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="text-right">
            <button type="button" className="text-white/80 hover:text-white">Mot de passe oublié ?</button>
          </div>

          <button 
            type="submit"
            className="w-full rounded-3xl bg-white text-amber-600 font-semibold py-4 shadow-soft hover:bg-white/90 disabled:opacity-70"
            disabled={isLoading}
          >
            {isLoading ? "CONNEXION EN COURS..." : "SE CONNECTER"}
          </button>

          <p className="text-center text-white/90">
            Vous n'avez pas de compte ? <a href="/signup" className="font-semibold hover:underline">Inscrivez-vous</a>
          </p>
        </form>
      </div>
    </div>
  );
}