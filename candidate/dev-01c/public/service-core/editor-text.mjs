export const labels={
 zone:'Strefa czasowa|Time zone|Zeitzone|Fuseau horaire|Fuso orario|Zona horaria|Časové pásmo',
 local:'Tylko lokalnie. PUSH używa W1. Zamknij inne wersje aplikacji.|Local only. PUSH uses W1. Close other versions.|Nur lokal. PUSH nutzt W1. Andere Versionen schließen.|En local. PUSH utilise W1. Fermez les autres versions.|Solo locale. PUSH usa W1. Chiudi le altre versioni.|Solo local. PUSH usa W1. Cierra las demás versiones.|Pouze místně. PUSH používá W1. Zavřete ostatní verze.',
 start:'Utwórz kopię i włącz W2|Back up and enable W2|Sichern und W2 aktivieren|Sauvegarder et activer W2|Salva copia e attiva W2|Crear copia y activar W2|Zálohovat a zapnout W2',
 save:'Zapisz|Save|Speichern|Enregistrer|Salva|Guardar|Uložit',
 scope:'Potwierdzam zakres i odczyty|Confirm scope and readings|Umfang und Werte bestätigen|Confirmer les opérations et relevés|Conferma intervento e letture|Confirmar alcance y lecturas|Potvrdit rozsah a údaje',
 original:'Odczyt|Reading|Messwert|Relevé|Lettura|Lectura|Odečet',
 projected:'Po korekcie|Adjusted|Korrigiert|Après correction|Corretto|Corregido|Po úpravě',
 export:'Pełna kopia W2 dla tego profilu i urządzenia|Full W2 backup for this profile and device|W2-Sicherung für dieses Profil und Gerät|Copie W2 pour ce profil et cet appareil|Copia W2 per questo profilo e dispositivo|Copia W2 para este perfil y dispositivo|Záloha W2 pro tento profil a zařízení',
 legacy:'138.0 • Eksport bez W2, w tym serwisów bez godzin i ich kosztów|138.0 • Export excludes W2 including services without hours and their costs|138.0 • Export ohne W2, Wartungen ohne Stunden und deren Kosten|138.0 • Export sans W2, interventions sans heures et leurs coûts|138.0 • Esporta senza W2, interventi senza ore e relativi costi|138.0 • Exportar sin W2, servicios sin horas y sus costes|138.0 • Export bez W2, servisů bez hodin a jejich nákladů',
 recover:'Wznów zapis lub napraw W2|Resume write or repair W2|Speichern fortsetzen oder W2 reparieren|Reprendre ou réparer W2|Riprendi o ripara W2|Reanudar o reparar W2|Pokračovat nebo opravit W2',
 undo:'Przywróć stan sprzed importu|Restore pre-import state|Stand vor Import laden|Restaurer avant import|Ripristina prima di importare|Restaurar estado anterior|Obnovit stav před importem',
 replace:'Zarchiwizować bieżące dane i zastąpić je kopią? Kopia może być starsza.|Archive current data and replace with a possibly older backup?|Aktuelle Daten archivieren und eventuell ältere Kopie laden?|Archiver et charger une copie potentiellement plus ancienne ?|Archiviare e caricare una copia forse meno recente?|¿Archivar y cargar una copia posiblemente anterior?|Archivovat a načíst možná starší zálohu?',
 blocked:'Zapis zablokowany. Sprawdź W1 i odzyskiwanie.|Writes blocked. Check W1 and recovery.|Schreibschutz. W1 und Wiederherstellung prüfen.|Écriture bloquée. Vérifiez W1 et la récupération.|Scrittura bloccata. Verifica W1 e recupero.|Escritura bloqueada. Revisa W1 y recuperación.|Zápis blokován. Zkontrolujte W1 a obnovu.',
 failed:'Zmiana odrzucona. Sprawdź dane i powiązania.|Change rejected. Check data and links.|Änderung abgelehnt. Daten und Verknüpfungen prüfen.|Modification refusée. Vérifiez les données et les liens.|Modifica rifiutata. Verifica dati e collegamenti.|Cambio rechazado. Revisa datos y vínculos.|Změna odmítnuta. Zkontrolujte údaje a vazby.'
};
export function label(key) {
  return labels[key].split('|')[['pl','en','de','fr','it','es','cs'].indexOf(window.bsI18n.language)];
}
