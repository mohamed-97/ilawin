import { useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { IconUser, IconMail, IconLock, IconCalendar, IconPhone, IconHome, IconPin } from "../components/Icons";
import { signup } from "../services/authService";

// Liste des pays avec leurs codes téléphoniques
const countryCodes = [
  { name: "France", code: "+33", flag: "🇫🇷" },
  { name: "Belgique", code: "+32", flag: "🇧🇪" },
  { name: "Suisse", code: "+41", flag: "🇨🇭" },
  { name: "Canada", code: "+1", flag: "🇨🇦" },
  { name: "Maroc", code: "+212", flag: "🇲🇦" },
  { name: "Algérie", code: "+213", flag: "🇩🇿" },
  { name: "Tunisie", code: "+216", flag: "🇹🇳" },
  { name: "Sénégal", code: "+221", flag: "🇸🇳" },
  { name: "Côte d'Ivoire", code: "+225", flag: "🇨🇮" },
];

export default function Signup() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    gender: "homme",
    date_of_birth: "",
    phone_number: "",
    country: "France",
    address: "",
    postal_code: "",
    city: ""
  });
  const [validationErrors, setValidationErrors] = useState({
    email: "",
    phone_number: ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Validation de l'email
    if (name === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value) && value !== "") {
        setValidationErrors(prev => ({ ...prev, email: "Format d'email invalide" }));
      } else {
        setValidationErrors(prev => ({ ...prev, email: "" }));
      }
    }
    
    // Validation du téléphone
    if (name === "phone_number") {
      const phoneRegex = /^\d+$/;
      if (!phoneRegex.test(value) && value !== "") {
        setValidationErrors(prev => ({ ...prev, phone_number: "Le numéro doit contenir uniquement des chiffres" }));
      } else {
        setValidationErrors(prev => ({ ...prev, phone_number: "" }));
      }
    }
  };

  const handleCountryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const selected = countryCodes.find(country => country.name === e.target.value);
    if (selected) {
      setSelectedCountry(selected);
      setFormData(prev => ({ ...prev, country: selected.name }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Vérification des erreurs de validation
    if (validationErrors.email || validationErrors.phone_number) {
      setError("Veuillez corriger les erreurs dans le formulaire");
      return;
    }
    
    setIsLoading(true);
    setError("");

    // Formatage du numéro de téléphone avec le code pays
    const formattedData = {
      ...formData,
      phone_number: formData.phone_number ? `${selectedCountry.code}${formData.phone_number}` : ""
    };

    try {
      await signup(formattedData);
      // Redirection vers la page de connexion après inscription réussie
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Une erreur est survenue lors de l'inscription");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-zinc-900 via-amber-900/40 to-yellow-500">
      <div className="max-w-4xl mx-auto px-6 pt-16 pb-24 text-white">
        <div className="space-y-2 mb-8 text-center">
          <h1 className="text-5xl font-bold tracking-wide">iLawinn</h1>
          <p className="text-white/90 text-lg">Créez votre compte</p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-white p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Grille pour les champs du formulaire */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Field 
                icon={<IconUser />} 
                placeholder="Nom d'utilisateur" 
                name="username" 
                value={formData.username} 
                onChange={handleChange} 
                required 
              />
            </div>
            
            <div>
              <Field 
                icon={<IconMail />} 
                placeholder="Email" 
                type="email" 
                name="email" 
                value={formData.email} 
                onChange={handleChange} 
                required 
              />
              {validationErrors.email && (
                <p className="text-red-400 text-sm mt-1">{validationErrors.email}</p>
              )}
            </div>
            
            <div>
              <Field 
                icon={<IconLock />} 
                placeholder="Mot de passe" 
                type="password" 
                name="password" 
                value={formData.password} 
                onChange={handleChange} 
                required 
              />
            </div>
            
            <div className="flex items-center space-x-2 bg-white/10 p-3 rounded-lg">
              <IconUser />
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full bg-transparent outline-none text-white"
              >
                <option value="homme" className="bg-zinc-800">Homme</option>
                <option value="femme" className="bg-zinc-800">Femme</option>
                <option value="autre" className="bg-zinc-800">Autre</option>
              </select>
            </div>
            
            <div>
              <Field 
                icon={<IconCalendar />} 
                placeholder="Date de naissance" 
                type="date" 
                name="date_of_birth" 
                value={formData.date_of_birth} 
                onChange={handleChange} 
              />
            </div>
            
            <div className="flex items-center space-x-2 bg-white/10 p-3 rounded-lg">
              <IconPhone />
              <div className="flex w-full">
                <select
                  value={selectedCountry.name}
                  onChange={handleCountryChange}
                  className="bg-transparent outline-none text-white mr-2 border-r border-white/20 pr-2"
                >
                  {countryCodes.map(country => (
                    <option key={country.code} value={country.name} className="bg-zinc-800">
                      {country.flag} {country.name} ({country.code})
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  name="phone_number"
                  placeholder="Téléphone"
                  value={formData.phone_number}
                  onChange={handleChange}
                  className="w-full bg-transparent outline-none text-white placeholder:text-white/70"
                />
              </div>
            </div>
            {validationErrors.phone_number && (
              <p className="text-red-400 text-sm mt-1 md:col-start-2">{validationErrors.phone_number}</p>
            )}
            
            <div className="md:col-span-2">
              <Field 
                icon={<IconHome />} 
                placeholder="Adresse" 
                name="address" 
                value={formData.address} 
                onChange={handleChange} 
              />
            </div>
            
            <div>
              <Field 
                icon={<IconPin />} 
                placeholder="Code postal" 
                name="postal_code" 
                value={formData.postal_code} 
                onChange={handleChange} 
              />
            </div>
            
            <div>
              <Field 
                icon={<IconHome />} 
                placeholder="Ville" 
                name="city" 
                value={formData.city} 
                onChange={handleChange} 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className={`w-full rounded-3xl ${isLoading ? 'bg-gray-400' : 'bg-white'} text-amber-600 font-semibold py-4 shadow-soft hover:bg-white/90 flex justify-center items-center`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-amber-600 mr-2"></div>
                INSCRIPTION EN COURS...
              </>
            ) : (
              "S'INSCRIRE"
            )}
          </button>

          <p className="text-center text-white/90">
            Vous avez déjà un compte ? <a href="/" className="font-semibold hover:underline">Connectez-vous</a>
          </p>
        </form>
      </div>
    </div>
  );
}