'use client';
import { useEffect, useState, useRef, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  GraduationCap,
  MapPin,
  ShoppingBag,
  Store,
  X,
  ChartNoAxesCombined,
  SlidersHorizontal,
  Headphones,
  ReceiptText,
  Utensils,
  RotateCcw,
  Info,
} from 'lucide-react';
import { credits } from './photos';
import { useApp, go, change, get, initial, offline, time } from '../lib/store';
import { CareDesk } from './Care';
import { blocks, SEED_CAMPUSES, settleDue } from '@campus-plus/sim';
import { Home, Menu } from './Student';
import { Checkout, Orders, Comparison } from './Orders';
import { MerchantView, Ops } from './Business';
export function Back({
  text = 'Campus Local',
  path = '/storefront',
}: {
  text?: string;
  path?: string;
}) {
  return (
    <button className="back" onClick={() => go(path)}>
      <ArrowLeft />
      {text}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-body">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Toggle({
  active,
  click,
  children,
}: {
  active: boolean;
  click: () => void;
  children: ReactNode;
}) {
  return (
    <button className="toggle between" role="switch" aria-checked={active} onClick={click}>
      <span>{children}</span>
      <i />
    </button>
  );
}
function Access() {
  const a = useApp();
  const [email, setEmail] = useState('student@nitrr.ac.in'),
    [step, next] = useState(0),
    [code, input] = useState(''),
    [error, setError] = useState('');
  if (!a.verified)
    return (
      <div className="welcome">
        <div className="welcomeTop">
          <div className="brand">
            <b>
              <GraduationCap />
            </b>
            Campus<span>+</span>
          </div>
          <span className="tag">Simulated · Concept</span>
        </div>
        <div className="welcomeGrid">
          <div className="scene">
            <span className="eyebrow">
              <MapPin /> NIT Raipur
            </span>
            <h1>
              What’s for
              <br />
              dinner<span>?</span>
            </h1>
            <p>
              Nearby kitchens. One clear price
              <br />
              before you add a meal.
            </p>
          </div>
          <form
            className="gate"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              if (!step) {
                if (!/^[a-z0-9][a-z0-9._+-]{0,63}@nitrr[.]ac[.]in$/i.test(email.trim()))
                  return setError('Use a demo address ending in @nitrr.ac.in.');
                next(1);
              } else {
                if (code !== '246810')
                  return setError('Enter the six-digit demo code shown below.');
                change({ verified: true });
                go('/access');
              }
            }}
          >
            <div className="eyebrow">
              <GraduationCap /> Swiggy Student Rewards
            </div>
            <h2>{step ? 'Verify your email' : 'Student access'}</h2>
            <p>
              {step
                ? 'Enter the sample code to finish the campus check.'
                : 'Try Campus+ with the sample NIT Raipur email.'}
            </p>
            {!step ? (
              <label>
                College email
                <input
                  required
                  type="email"
                  autoComplete="off"
                  maxLength={80}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            ) : (
              <>
                <label>
                  Verification code
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    placeholder="6 digits"
                    value={code}
                    onChange={(e) => input(e.target.value)}
                  />
                </label>
                <button className="accent" type="button" onClick={() => input('246810')}>
                  Use demo code 246810
                </button>
              </>
            )}
            {error && (
              <div className="notice" role="alert">
                {error}
              </div>
            )}
            <button className="primary full">
              {step ? 'Verify student' : 'Get demo code'}
              <ArrowRight />
            </button>
            {step === 1 && (
              <button
                type="button"
                className="back"
                onClick={() => {
                  next(0);
                  input('');
                  setError('');
                }}
              >
                Change email
              </button>
            )}
            <small>Use the sample email. No message will be sent.</small>
          </form>
        </div>
      </div>
    );
  return (
    <section className="narrow">
      <div className="panel">
        <div className="eyebrow">
          <GraduationCap /> Verified via Student Rewards · Demo
        </div>
        <h1>Where should we deliver?</h1>
        <label>
          Campus
          <select defaultValue="nitr">
            {SEED_CAMPUSES.map((x) => (
              <option key={x.id} value={x.id} disabled={x.id !== 'nitr'}>
                {x.name} · {x.id === 'nitr' ? 'Pilot demo' : 'Future site'}
              </option>
            ))}
          </select>
        </label>
        <label>
          Delivery point
          <select value={a.block} onChange={(e) => change({ block: e.target.value })}>
            {blocks.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <div className="tint">
          <h3>Student Rewards</h3>
          <p>₹0 delivery on eligible Campus+ orders. One platform fee across kitchens.</p>
        </div>
        <button
          className="primary full"
          onClick={() => go(a.lines.length ? '/checkout' : '/storefront')}
        >
          {a.lines.length ? 'Review updated cart' : 'Explore Campus Local'}
          <ArrowRight />
        </button>
        <button className="back" onClick={() => change({ verified: false })}>
          Repeat demo verification
        </button>
      </div>
    </section>
  );
}
export function App() {
  const a = useApp(),
    [path, setPath] = useState(''),
    [pop, setPop] = useState('');
  useEffect(() => {
    const route = () => {
      setPop('');
      setPath(offline() ? location.hash.slice(1) || '/' : location.pathname + location.search);
    };
    const key = (e: KeyboardEvent) => {
      if (e.shiftKey && e.code === 'KeyD' && !(e.target instanceof HTMLInputElement))
        setPop('demo');
    };
    void useApp.persist.rehydrate();
    route();
    if (new URLSearchParams(location.search).get('demo') === '1') setPop('demo');
    window.addEventListener('popstate', route);
    window.addEventListener('hashchange', route);
    window.addEventListener('campus-route', route);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('popstate', route);
      window.removeEventListener('hashchange', route);
      window.removeEventListener('campus-route', route);
      window.removeEventListener('keydown', key);
    };
  }, []);
  useEffect(() => {
    if (!a.orders.some((o) => o.refundStatus === 'approved')) return;
    const process = () => {
      const orders = get().orders,
        next = orders.map((o) => settleDue(o));
      if (next.some((o, i) => o !== orders[i])) change({ orders: next });
    };
    process();
    const interval = setInterval(process, 500);
    return () => clearInterval(interval);
  }, [a.orders]);
  const [url = '', query = ''] = path.split('?'),
    section = url.split('/')[1],
    id = url.split('/')[2];
  const home = !section || section === 'storefront';
  const count = a.lines.reduce((n, l) => n + l.qty, 0);
  function navigate(p: string) {
    setPop('');
    go(p);
  }
  const options = [
    { name: 'Campus Local', icon: Utensils, path: '/' },
    { name: 'My orders', icon: ReceiptText, path: '/order' },
    { name: 'Student access', icon: GraduationCap, path: '/access' },
    { name: 'Merchant dashboard', icon: Store, path: '/merchant' },
    { name: 'Customer care', icon: Headphones, path: '/care' },
    { name: 'Swiggy operations', icon: ChartNoAxesCombined, path: '/ops' },
  ];
  if (!path)
    return (
      <div className="loading">
        Campus<span>+</span>
      </div>
    );
  if (!a.verified) return <Access />;
  return (
    <>
      <header>
        <div className="wrap nav">
          <button className="brand" onClick={() => navigate('/')}>
            <b>
              <GraduationCap size={24} />
            </b>
            Campus<span>+</span>
          </button>
          <button className="location" onClick={() => navigate('/access')}>
            <MapPin />
            <span>
              NIT Raipur<small>{a.block}</small>
            </span>
            <ChevronDown />
          </button>
          <div className="navlinks">
            {options.slice(0, 2).map((o, i) => (
              <button
                className={(!i && home) || (i && section === 'order') ? 'active' : ''}
                key={o.path}
                onClick={() => navigate(o.path)}
              >
                <o.icon />
                {i ? 'Orders' : 'Explore'}
              </button>
            ))}
            <button
              className={['ops', 'merchant', 'care'].includes(section || '') ? 'active' : ''}
              onClick={() => setPop('tools')}
            >
              <ChartNoAxesCombined />
              Dashboards
              <ChevronDown size={14} />
            </button>
          </div>
          <button
            className="cartbtn"
            aria-label={'Cart, ' + count + ' items'}
            onClick={() => navigate('/checkout')}
          >
            <ShoppingBag />
            <span>Cart </span>
            {count > 0 && (
              <>
                <strong>{count}</strong>
                <i className="assist"> items</i>
              </>
            )}
          </button>
          <button className="icon" aria-label="Demo controls" onClick={() => setPop('demo')}>
            <SlidersHorizontal />
          </button>
        </div>
        <div className="demoRibbon">Swiggy concept · Simulated prices and orders</div>
      </header>
      <main className="wrap">
        {home ? (
          <Home open={setPop} />
        ) : section === 'access' ? (
          <Access />
        ) : section === 'menu' ? (
          <Menu key={path} id={id || ''} selected={new URLSearchParams(query).get('item') || ''} />
        ) : section === 'checkout' ? (
          <Checkout />
        ) : section === 'order' ? (
          <Orders key={id} id={id} />
        ) : section === 'merchant' ? (
          <MerchantView />
        ) : section === 'care' ? (
          <CareDesk />
        ) : section === 'ops' ? (
          <Ops />
        ) : (
          <Access />
        )}
      </main>
      <footer className="wrap between">
        <span>Campus+ &nbsp; / &nbsp; Smooth Operator · NIT Raipur</span>
        <button onClick={() => setPop('about')}>
          <Info />
          Simulation · No real payments
        </button>
      </footer>
      <nav className="mobile">
        {options.slice(0, 3).map((o, i) => (
          <button key={o.name} onClick={() => navigate(o.path)}>
            <o.icon />
            {['Explore', 'Orders', 'Access'][i]}
          </button>
        ))}
        <button onClick={() => setPop('tools')}>
          <ChartNoAxesCombined />
          Dashboards
        </button>
      </nav>
      {pop && (
        <Modal
          title={
            pop === 'tools'
              ? 'Switch view'
              : pop === 'demo'
                ? 'Demo controls'
                : pop === 'compare'
                  ? 'How pricing works'
                  : 'About this simulation'
          }
          close={() => setPop('')}
        >
          {pop === 'compare' ? (
            <>
              <Comparison />
            </>
          ) : pop === 'tools' ? (
            options.map((o) => (
              <button className="switcher" key={o.name} onClick={() => navigate(o.path)}>
                <o.icon />
                {o.name}
                <ArrowRight />
              </button>
            ))
          ) : pop === 'demo' ? (
            <>
              <p>
                Try a different service window or playback speed. Changes apply to new quotes only.
              </p>
              <label>
                Simulated campus time · {time(a.minute)}
                <input
                  type="time"
                  value={
                    String(Math.floor(a.minute / 60)).padStart(2, '0') +
                    ':' +
                    String(a.minute % 60).padStart(2, '0')
                  }
                  onChange={(e) => {
                    if (e.target.value) change({ minute: e.target.valueAsNumber / 60000 });
                  }}
                />
              </label>
              <div className="row wraprow">
                {[510, 780, 1200, 1380, 60].map((m) => (
                  <button
                    key={m}
                    className={'chip ' + (m === a.minute ? 'on' : '')}
                    onClick={() => change({ minute: m })}
                  >
                    {time(m).replace(' IST', '')}
                  </button>
                ))}
              </div>
              <label>
                Playback speed
                <select value={a.speed} onChange={(e) => change({ speed: Number(e.target.value) })}>
                  {[1, 10, 30, 60].map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </label>
              <button className="switcher" onClick={() => navigate('/access')}>
                <GraduationCap />
                Student Rewards · {a.verified ? 'Verified' : 'Optional'}
                <ArrowRight />
              </button>
              <button
                className="back"
                onClick={() => {
                  if (
                    !get().orders.length ||
                    confirm('Reset this demo, including order history?')
                  ) {
                    change(initial);
                    navigate('/');
                  }
                }}
              >
                <RotateCcw />
                Reset demo
              </button>
            </>
          ) : (
            <>
              <p>
                This is a private student prototype for Food for Thought 2.0. Every kitchen, route,
                ETA, menu price and delivery quote is simulated. Food images are illustrative.
              </p>
              <details>
                <summary>Photo credits</summary>
                <p>Wikimedia Commons · cropped and converted to WebP, with the same licences.</p>
                {credits.map(([name, url, license, link]) => (
                  <p key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      {name}
                    </a>{' '}
                    ·{' '}
                    <a href={link} target="_blank" rel="noreferrer">
                      {license}
                    </a>
                  </p>
                ))}
              </details>
              <small>{offline() ? 'Offline catalogue' : 'Demo catalogue'} · No real payments</small>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
