import React, { useState, useEffect } from 'react';
import { MenuItem, MenuType, Language } from '../types';

interface EditItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: MenuItem | null;
  onSave: (item: MenuItem, originalId?: string) => void;
  onDelete: (id: string) => void;
}

const EditItemModal: React.FC<EditItemModalProps> = ({ isOpen, onClose, item, onSave, onDelete }) => {
  const [formData, setFormData] = useState<MenuItem | null>(null);
  const [originalId, setOriginalId] = useState<string>('');
  const [activeLang, setActiveLang] = useState<Language>('es');

  useEffect(() => {
    if (item) {
      setFormData({ ...item });
      setOriginalId(item.id);
      setActiveLang('es');
    }
  }, [item]);

  if (!isOpen || !formData) return null;

  const handleChange = (field: keyof MenuItem, value: any) => {
    setFormData(prev => prev ? { ...prev, [field]: value } : null);
  };

  // Helper to handle multilingual fields based on active tab
  const handleTextChange = (field: 'name' | 'description' | 'pairingNote', value: string) => {
    if (!formData) return;
    
    if (activeLang === 'es') {
      handleChange(field, value);
    } else if (activeLang === 'en') {
      handleChange(`${field}_en` as keyof MenuItem, value);
    } else if (activeLang === 'fr') {
      handleChange(`${field}_fr` as keyof MenuItem, value);
    }
  };

  const getTextValue = (field: 'name' | 'description' | 'pairingNote') => {
    if (!formData) return '';
    
    if (activeLang === 'es') {
      return formData[field] || '';
    } else if (activeLang === 'en') {
      return formData[`${field}_en` as keyof MenuItem] as string || '';
    } else if (activeLang === 'fr') {
      return formData[`${field}_fr` as keyof MenuItem] as string || '';
    }
    return '';
  };

  const handleDeleteClick = () => {
    const itemName = getTextValue('name') || formData.name || 'Elemento';
    
    const message = activeLang === 'en' ? `Are you sure you want to delete "${itemName}"?` :
                    activeLang === 'fr' ? `Êtes-vous sûr de vouloir supprimer "${itemName}" ?` :
                    `¿Seguro que quieres eliminar "${itemName}" de la carta?`;

    if (window.confirm(message)) {
      // Use originalId if available to ensure we delete the correct record 
      // even if the ID input was currently being edited in the form.
      onDelete(originalId || formData.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-quercus-800 text-white p-4 flex justify-between items-center">
          <h3 className="font-serif text-lg font-bold">
             {originalId && originalId.startsWith('imported_') ? 'Editar Elemento Importado' : formData.name ? 'Editar Elemento' : 'Nuevo Elemento'}
          </h3>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 space-y-4 overflow-y-auto">
          
          {/* ID Field (Advanced) */}
          <div className="bg-quercus-50 p-3 rounded border border-quercus-200">
            <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">
              ID (Identificador Único)
            </label>
            <input 
              type="text" 
              value={formData.id}
              onChange={(e) => handleChange('id', e.target.value)}
              className="w-full border border-quercus-300 rounded p-2 text-quercus-900 text-sm font-mono focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500 bg-white"
            />
            {formData.id !== originalId && (
              <div className="mt-2 flex items-start gap-2 text-amber-700 text-xs bg-amber-50 p-2 rounded border border-amber-200 animate-pulse">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span>
                  <strong>Atención:</strong> Estás cambiando el ID. Asegúrate de que el nuevo ID sea único para evitar conflictos.
                </span>
              </div>
            )}
          </div>

          {/* Language Tabs for Text Fields */}
          <div className="flex border-b border-quercus-200 mb-2">
            {(['es', 'en', 'fr'] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setActiveLang(lang)}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                  activeLang === lang 
                  ? 'border-quercus-800 text-quercus-800' 
                  : 'border-transparent text-quercus-400 hover:text-quercus-600'
                }`}
              >
                {lang === 'es' ? 'Español' : lang === 'en' ? 'English' : 'Français'}
              </button>
            ))}
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">
              Nombre ({activeLang.toUpperCase()})
            </label>
            <input 
              type="text" 
              value={getTextValue('name')}
              placeholder={activeLang === 'es' ? "Ej. Solomillo" : activeLang === 'en' ? "E.g. Sirloin" : "Ex. Faux-filet"}
              onChange={(e) => handleTextChange('name', e.target.value)}
              className="w-full border border-quercus-300 rounded p-2 text-quercus-900 focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">
              Descripción ({activeLang.toUpperCase()})
            </label>
            <textarea 
              rows={3}
              value={getTextValue('description')}
              placeholder={activeLang === 'es' ? "Descripción detallada..." : "Detailed description..."}
              onChange={(e) => handleTextChange('description', e.target.value)}
              className="w-full border border-quercus-300 rounded p-2 text-quercus-900 focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
            />
          </div>

          {/* Pairing Note (Language Specific) */}
          <div>
            <label className="block text-xs font-bold text-quercus-600 uppercase mb-1 flex justify-between">
              <span>Nota de Maridaje ({activeLang.toUpperCase()})</span>
              <span className="text-quercus-400 font-normal normal-case text-[10px] italic">
                {formData.type === MenuType.FOOD 
                  ? (activeLang === 'es' ? 'Sugerencia de Vino (Visible)' : activeLang === 'en' ? 'Wine Suggestion (Visible)' : 'Suggestion de Vin (Visible)')
                  : (activeLang === 'es' ? 'Sugerencia de Comida (Visible)' : activeLang === 'en' ? 'Food Suggestion (Visible)' : 'Suggestion de Mets (Visible)')
                }
              </span>
            </label>
            <input 
              type="text" 
              value={getTextValue('pairingNote')}
              placeholder={activeLang === 'es' ? "Ej. Ideal con un Ribera del Duero." : "E.g. Best pairs with Ribera del Duero."}
              onChange={(e) => handleTextChange('pairingNote', e.target.value)}
              className="w-full border border-quercus-300 bg-quercus-50/50 rounded p-2 text-quercus-900 text-sm focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
            />
          </div>
          
          <hr className="border-quercus-100" />

          {/* Image URL (Shared) */}
          <div className="flex gap-4">
             <div className="flex-1">
                 <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">
                   URL de la Imagen (Opcional)
                 </label>
                 <input 
                  type="text" 
                  value={formData.imageUrl || ''}
                  placeholder="https://..."
                  onChange={(e) => handleChange('imageUrl', e.target.value)}
                  className="w-full border border-quercus-300 rounded p-2 text-quercus-900 text-sm font-mono focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
                />
             </div>
             <div className="flex-1">
                 <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">
                   URL Sticker (Opcional)
                 </label>
                 <input 
                  type="text" 
                  value={formData.stickerUrl || ''}
                  placeholder="https://..."
                  onChange={(e) => handleChange('stickerUrl', e.target.value)}
                  className="w-full border border-quercus-300 rounded p-2 text-quercus-900 text-sm font-mono focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
                />
             </div>
          </div>
          <p className="text-[10px] text-quercus-500">
             Sticker: imagen decorativa superpuesta (ej. "Nuevo", "Recomendado"). Aparecerá en la esquina superior derecha.
          </p>

          {/* Price and Availability */}
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">Precio (€)</label>
              <input 
                type="number" 
                step="0.50"
                value={formData.price}
                onChange={(e) => handleChange('price', parseFloat(e.target.value))}
                className="w-full border border-quercus-300 rounded p-2 text-quercus-900 focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={formData.available}
                  onChange={(e) => handleChange('available', e.target.checked)}
                  className="w-5 h-5 text-quercus-800 rounded focus:ring-quercus-500 accent-quercus-800"
                />
                <span className="ml-2 text-sm text-quercus-800 font-medium">Disponible</span>
              </label>
            </div>
          </div>

           {/* Allergens (Only for Food) */}
           {formData.type === MenuType.FOOD && (
              <div>
                <label className="block text-xs font-bold text-quercus-600 uppercase mb-1">Alérgenos (separados por coma)</label>
                <input 
                  type="text" 
                  placeholder="Gluten, Lácteos, Frutos secos..."
                  value={formData.allergens?.join(', ') || ''}
                  onChange={(e) => handleChange('allergens', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                  className="w-full border border-quercus-300 rounded p-2 text-quercus-900 text-sm focus:ring-2 focus:ring-quercus-500 focus:border-quercus-500"
                />
              </div>
           )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-quercus-50 border-t border-quercus-200 flex justify-between gap-2">
          <button 
            onClick={handleDeleteClick}
            className="px-4 py-2 text-red-600 hover:bg-red-50 rounded transition-colors flex items-center gap-1 text-sm font-medium"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Eliminar
          </button>
          
          <div className="flex gap-2">
            <button 
                onClick={onClose}
                className="px-4 py-2 text-quercus-600 hover:bg-quercus-200 rounded transition-colors text-sm font-medium"
            >
                Cancelar
            </button>
            <button 
                onClick={() => onSave(formData, originalId)}
                className="px-6 py-2 bg-quercus-800 text-white rounded hover:bg-quercus-700 transition-colors shadow-sm text-sm font-medium"
            >
                Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditItemModal;