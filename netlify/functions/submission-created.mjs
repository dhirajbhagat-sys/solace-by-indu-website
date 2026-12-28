// Netlify verified form event, legacy event filename provides submission id and timestamp.
// No browser-callable handler is intended; Netlify verifies platform-event signatures.
// The legacy payload has stable submission id, unlike the field-only modern event.
const RELAY_ENDPOINT = 'https://relay-whatsapp-studio.alightboar16.chatgpt.site/api/events/solace';
const SITE_FORM = 'enquiry';

export function buildLead(payload) {
  if (payload?.form_name !== SITE_FORM) return null;
  const d = payload.data || {};
  if (d.consent !== 'yes' || d['bot-field']) return null;
  const name = typeof d.name === 'string' ? d.name.trim().slice(0,100) : '';
  const email = typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
  const id = typeof payload.id === 'string' ? payload.id : '';
  const timestamp = Date.parse(payload.created_at);
  if (!name || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[A-Za-z0-9_-]{8,100}$/.test(id) || !Number.isFinite(timestamp)) {
    throw new Error('Verified enquiry is missing required contact or submission metadata.');
  }
  // Do not forward phone, interest, private message, IP, or other personal narrative.
  return {
    event: 'lead.created',
    event_id: 'netlify-enquiry-' + id,
    customer: {
      name, email,
      enquiry_response_consent: true,
      whatsapp_opt_in: false,
      email_marketing_opt_in: false,
      consent_source: 'Solace website enquiry form',
      consent_timestamp: new Date(timestamp).toISOString(),
    },
    data: {},
  };
}

export default async function handler(req) {
  const {payload} = await req.json();
  const event = buildLead(payload);
  if (!event) return new Response(null, {status: 204});
  const eventKey = Netlify.env.get('RELAY_SOLACE_EVENT_KEY');
  const access = Netlify.env.get('RELAY_SITES_ACCESS_TOKEN');
  if (!eventKey || !access) throw new Error('Relay function secrets are missing.');
  let status = 0;
  for (let attempt=0;attempt<2;attempt++) {
    try {
      const response = await fetch(RELAY_ENDPOINT, {
        method:'POST', redirect:'error',
        signal:AbortSignal.timeout(18000),
        headers: {
          'Content-Type':'application/json',
          'X-Relay-Event-Key':eventKey,
          'OAI-Sites-Authorization':'Bearer '+access.replace(/^Bearer\s+/i,''),
        },
        body: JSON.stringify(event),
      });
      status = response.status;
      if (status === 202 || status === 200) {
        const result = await response.json();
        if ((result.intakeAccepted === true || result.sending === false) && (result.duplicate === true || result.status === 'Received')) {
          console.log('Solace enquiry accepted by Relay; check Relay for email dispatch status.');
          return new Response(null,{status:204});
        }
        throw new Error('Unexpected Relay response.');
      }
      if (status !== 409 && status < 500) break;
    } catch {
      // A timeout may be an accepted event; retry with the same submission ID.
      status=0;
    }
  }
  // Never log visitor details, request headers, secrets, or response bodies.
  throw new Error('Relay enquiry staging failed (HTTP '+(status||'unconfirmed')+').');
}
