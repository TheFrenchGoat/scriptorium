// Question du compteur anonyme, posee une seule fois sur l'accueil, puis envoi
// des signaux si la reponse est oui.
import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { countUsage, setUsageChoice, usageChoice } from '../../lib/usage';
import { Modal } from './Modal';

const EVERY_MS = 60 * 60 * 1000;

export function UsageCounter({ ready }: { ready: boolean }) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    void countUsage();
    // Logiciel laisse ouvert plusieurs jours.
    const timer = window.setInterval(() => { void countUsage(); }, EVERY_MS);
    return () => { window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (usageChoice() !== null) return;
    void window.api.usageActive().then((active) => { if (active) setAsk(true); }).catch(() => undefined);
  }, []);

  const answer = (choice: 'yes' | 'no'): void => {
    setUsageChoice(choice);
    setAsk(false);
  };

  // Jamais par-dessus le texte ni les nouveautes.
  if (!ask || !ready) return null;
  return (
    <Modal
      open
      title={en ? 'Help count the users?' : 'Aider à compter les utilisateurs ?'}
      width={520}
      maxHeight="85vh"
      onCancel={() => { answer('no'); }}
      footer={(
 <>
   <button type="button" id="usageNo" onClick={() => { answer('no'); }}>{en ? 'No, thanks' : 'Non merci'}</button>
   <button type="button" id="usageYes" onClick={() => { answer('yes'); }}>{en ? 'Yes, I agree' : 'Oui, j’accepte'}</button>
        </>
      )}
    >
      <p>{en
        ? 'Scriptorium is free, and its author does not know how many people use it. You can help with an anonymous counter. Nothing is sent without your agreement, and the app works the same either way.'
 : 'Scriptorium est gratuit, et son auteur ne sait pas combien de personnes l’utilisent. Vous pouvez l’aider avec un compteur anonyme. Rien n’est envoyé sans votre accord, et le logiciel marche pareil dans les deux cas.'}</p>
      <ul className="whats-new-list">
        <li>{en
   ? 'Sent: “first time”, “used today” (once a day at most) and “used this month”, with the app version and “Windows”.'
   : 'Envoyé : « première fois », « utilisé aujourd’hui » (une fois par jour au plus) et « utilisé ce mois-ci », avec la version du logiciel et « Windows ».'}</li>
        <li>{en
   ? 'Never sent: your texts, your projects, your name or an identifier of your computer.'
          : 'Jamais envoyé : vos textes, vos projets, votre nom ou un identifiant de votre ordinateur.'}</li>
 <li>{en
          ? 'The Aptabase service, on servers in the European Union, receives your IP address like any website. It says it works out the country and region from it, without storing the address.'
          : 'Le service Aptabase, sur des serveurs de l’Union européenne, reçoit votre adresse IP comme tout site web. Il indique en déduire le pays et la région, sans conserver l’adresse.'}</li>
      </ul>
      <p className="backup-section-hint">{en ? 'You can change your mind at any time in Settings, Credits tab.' : 'Vous pouvez changer d’avis à tout moment dans Paramètres, onglet Crédits.'}</p>
    </Modal>
  );
}
