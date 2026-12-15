import {useId,useRef,useState,useEffect} from "react";
import {Link,useFetcher,useActionData,useLocation,useLoaderData} from "react-router";
import {callbackCountries,callbackDestinations,validateCallback,type CallbackField,type CallbackResult} from "@roniella/shared/callback";
import type {PublicSiteContent} from "@roniella/shared/site-content";
import { Arrow } from "./travel-visuals";
export function CallbackForm({content,headingLevel=3}:{content:PublicSiteContent;headingLevel?:2|3}){
  const Heading=headingLevel===2?'h2':'h3';
  const id=useId(),fetcher=useFetcher<CallbackResult>(),action=useActionData<CallbackResult>(),location=useLocation();
  const destinations=callbackDestinations(content),submission=useRef<string>(undefined);
  const success=useRef<HTMLElement>(null);
  const reply=fetcher.data??action,busy=fetcher.state!=="idle";
  const {callbackCountries: countries, tourDestination} = useLoaderData<{
    callbackCountries: ReturnType<typeof callbackCountries>;
    tourDestination?: string;
  }>();
  const [country,setCountry]=useState(reply?.values?.country??"IL");
  const [errors,setErrors]=useState<Partial<Record<CallbackField,string>>>(reply?.errors??{});
  useEffect(()=>{if(reply?.ok)success.current?.focus();else if(reply?.errors){setErrors(reply.errors);focusError(reply.errors);}},[reply]);
  const focusError=(errors:Partial<Record<CallbackField,string>>)=>requestAnimationFrame(()=>document.getElementById(`${id}-${Object.keys(errors)[0]==="privacy"?"privacyAccepted":Object.keys(errors)[0]}`)?.focus());
  const inputClass=(field:CallbackField)=>errors[field]?"has-error":undefined;
  const error=(field:CallbackField)=>errors[field]?<p className="callback-field-error" id={`${id}-${field}-error`}>{errors[field]}</p>:null;
  function validateFields(element: HTMLFormElement) {
    const form = new FormData(element);
    return validateCallback({
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      country: String(form.get("country") ?? ""),
      email: String(form.get("email") ?? ""),
      destination: String(form.get("destination") ?? ""),
      privacyAccepted: form.get("privacyAccepted") === "on",
    }, destinations).errors;
  }
  function clearCorrectedErrors(element: HTMLFormElement, changed: EventTarget) {
    if (!(changed instanceof HTMLInputElement || changed instanceof HTMLSelectElement)) return;
    const name = changed.name === "privacyAccepted" ? "privacy" : changed.name;
    // Email domain errors come from the server. Keep them until the visitor edits the email.
    const fields = (Object.keys(errors) as CallbackField[]).filter(
      field => field === name || (name === "country" && field === "phone"),
    );
    if (!fields.length) return;
    const current = validateFields(element);
    const remaining = { ...errors };
    for (const field of fields) {
      if (current[field]) remaining[field] = current[field];
      else delete remaining[field];
    }
    if (fields.some(field => remaining[field] !== errors[field])) setErrors(remaining);
  }
  if (reply?.ok) return (
    <section id="callback-form" className="callback-card callback-success" ref={success} role="status" tabIndex={-1}>
      <span aria-hidden="true">✓</span>
      <Heading>תודה, הפנייה נשלחה!</Heading>
      <p>נחזור אליכם לשיחה על המסע הבא שלכם.</p>
    </section>
  );
  // A native POST should return to the result even at the end of a long tour page.
  const actionPath = location.pathname === "/" ? "/?index" : location.pathname;
  return <section id="callback-form" className="callback-card" aria-labelledby={`${id}-title`}>
    <Heading id={`${id}-title`}>השאירו פרטים ונחזור אליכם</Heading><p className="callback-intro">נשמח להכיר, לענות על שאלות ולעזור לבחור את המסע המתאים.</p>
    <fetcher.Form method="post" action={`${actionPath}#callback-form`} noValidate className="callback-form"
      aria-busy={busy} onChange={event => clearCorrectedErrors(event.currentTarget, event.target)} onSubmit={event=>{
      const current = validateFields(event.currentTarget);
      setErrors(current);
      if (Object.keys(current).length) {
        event.preventDefault();
        focusError(current);
        return;
      }
      submission.current??=crypto.randomUUID();
      (event.currentTarget.elements.namedItem("submissionId") as HTMLInputElement).value=submission.current;
    }}>
      <input type="hidden" name="submissionId" defaultValue=""/>
      <div className="callback-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <div className="callback-fields">
        <div><label htmlFor={`${id}-name`}>שם מלא <span aria-hidden="true">*</span></label><input id={`${id}-name`} name="name" autoComplete="name" defaultValue={reply?.values?.name} maxLength={100} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name?`${id}-name-error`:undefined} className={inputClass("name")}/>{error("name")}</div>
        <div><label htmlFor={`${id}-phone`}>מספר טלפון לחזרה <span aria-hidden="true">*</span></label><div className="callback-phone-row"><div><label className="callback-country-label" htmlFor={`${id}-country`}>מדינה</label><select id={`${id}-country`} name="country" defaultValue={country} onChange={event=>setCountry(event.target.value)} aria-invalid={Boolean(errors.country)} aria-describedby={errors.country?`${id}-country-error`:undefined}>{countries.map(item=><option value={item.code} key={item.code}>{`${item.label} \u2066(+${item.callingCode})\u2069`}</option>)}</select></div><input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={reply?.values?.phone} dir="ltr" maxLength={32} required placeholder={country==="IL"?"050-5202480":""} aria-invalid={Boolean(errors.phone)} aria-describedby={`${id}-phone-help${errors.phone?` ${id}-phone-error`:""}`} className={inputClass("phone")}/></div><p className="callback-help" id={`${id}-phone-help`}>נא לבדוק את המספר ואת המדינה — למספר הזה נחזור אליכם.</p>{error("country")}{error("phone")}</div>
        <div><label htmlFor={`${id}-email`}>כתובת דוא״ל <span className="callback-optional">(לא חובה)</span></label><input id={`${id}-email`} name="email" type="email" inputMode="email" autoComplete="email" defaultValue={reply?.values?.email} dir="ltr" maxLength={254} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email?`${id}-email-error`:undefined} className={inputClass("email")}/>{error("email")}</div>
        <div>
          <label htmlFor={`${id}-destination`}>איזה יעד מעניין אתכם? <span aria-hidden="true">*</span></label>
          <select id={`${id}-destination`} name="destination" required
            defaultValue={reply?.values?.destination ?? tourDestination ?? ""}
            aria-invalid={Boolean(errors.destination)} aria-describedby={errors.destination ? `${id}-destination-error` : undefined}
            className={inputClass("destination")}>
            <option value="" disabled>בחרו יעד</option>
            {destinations.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          {error("destination")}
        </div>
      </div>
      <div className="callback-consent"><input id={`${id}-privacyAccepted`} name="privacyAccepted" type="checkbox" required defaultChecked={reply?.values?.privacyAccepted??false} aria-invalid={Boolean(errors.privacy)} aria-describedby={errors.privacy?`${id}-privacy-error`:undefined}/><label htmlFor={`${id}-privacyAccepted`}>קראתי את <Link to="/privacy/" target="_blank" rel="noopener">מדיניות הפרטיות</Link> ואני מסכים/ה לשימוש בפרטים כדי שתחזרו אליי בנוגע לפנייה.</label></div>{error("privacy")}
      {Object.keys(errors).length>0&&<p role="alert" className="callback-field-error">יש לבדוק את השדות המסומנים לפני השליחה.</p>}
      {reply?.message&&<p role="alert" className="callback-field-error">{reply.message}</p>}
      <button type="submit" className="editorial-button" disabled={busy}>{busy?"שולחים את הפרטים…":"שליחת הפרטים לשיחה חוזרת"}<Arrow /></button>
      <p className="callback-help">הפרטים ישמשו למענה לפנייה בלבד. שדות המסומנים ב־* הם חובה.</p>
    </fetcher.Form>
  </section>;
}
