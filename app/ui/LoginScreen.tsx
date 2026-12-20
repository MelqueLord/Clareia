'use client';

import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BarChart3, Building2, Check, CheckCircle2, Compass, Download, Eye, EyeOff, FileText, LockKeyhole, Mic, ShieldCheck, Sparkles, Target, Wallet } from 'lucide-react';
import { authClient } from '../../lib/auth-client';
import type { Space } from '../../lib/model';
import InstallAppCard from './InstallAppCard';
import { anonymousId, trackFunnel } from '../../lib/funnel-client';

type InstallPrompt = { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };

export default function LoginScreen({ onLogin, installPrompt, onInstallUsed }: { onLogin: () => void; installPrompt: InstallPrompt | null; onInstallUsed: () => void }) {
  const [profile, setProfile] = useState<Space>('pf');
  const [demoView, setDemoView] = useState<'budget' | 'margin' | 'change'>('budget');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const profileName = profile === 'mei' ? 'MEI' : 'pessoa física';
  useEffect(() => { trackFunnel('ViewContent', { subject: `${anonymousId()}:${window.location.pathname}:${new Date().toISOString().slice(0, 10)}` }); }, []);

  function choose(p: Space) {
    setProfile(p);
    setError('');
  }

  function startTrial(p: Space = profile) {
    choose(p);
    setMode('signup');
    window.setTimeout(() => document.getElementById('acesso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40);
  }

  async function installFromTop() {
    if (!installPrompt) {
      document.querySelector('.landing-install')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } finally {
      onInstallUsed();
    }
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup' && password !== confirmPassword) throw new Error('As senhas não conferem.');
      const normalizedEmail = email.trim().toLowerCase();
      const result = mode === 'signup'
        ? await authClient.signUp.email({ email: normalizedEmail, password, name: name.trim() || normalizedEmail.split('@')[0], space: profile })
        : await authClient.signIn.email({ email: normalizedEmail, password });

      if (result.error) throw new Error(result.error.message || (mode === 'signup' ? 'Não foi possível criar sua conta.' : 'Não foi possível entrar.'));
      const accountSpace = result.data?.user?.space;
      if (accountSpace && accountSpace !== profile) {
        await authClient.signOut();
        throw new Error(`Este e-mail já está cadastrado para ${accountSpace === 'mei' ? 'MEI' : 'pessoa física'}. Escolha esse acesso para entrar.`);
      }
      if (!result.data?.user) throw new Error(mode === 'signup' ? 'Não foi possível iniciar seu teste. Tente novamente.' : 'Não recebemos a confirmação da sua conta. Tente novamente.');
      if (mode === 'signup') trackFunnel('CompleteRegistration', { subject: result.data.user.id, space: profile });
      onLogin();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível entrar. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function requestRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRecoveryBusy(true);
    setRecoveryError('');
    setRecoveryMessage('');
    try {
      const response = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoveryEmail.trim().toLowerCase(), redirectTo: `${window.location.origin}/redefinir-senha` }),
      });
      if (!response.ok) throw new Error('Não foi possível registrar o pedido agora. Tente novamente.');
      setRecoveryMessage('Se este e-mail estiver cadastrado, enviaremos as instruções. Confira sua caixa de entrada e o spam. Se a mensagem não chegar, fale com o suporte.');
    } catch (cause) {
      setRecoveryError(cause instanceof Error ? cause.message : 'Não foi possível registrar o pedido agora.');
    } finally {
      setRecoveryBusy(false);
    }
  }

  return <div className="clareia-landing" id="inicio">
    <header className="landing-nav">
      <div className="landing-nav-inner">
        <a className="landing-brand" href="#inicio" aria-label="Clareia, início"><span><Compass size={21}/></span>clareia<span className="landing-brand-dot">.</span></a>
        <nav aria-label="Navegação principal"><a href="#como-funciona">Como funciona</a><a href="#fatura-pdf">Fatura PDF</a><a href="#planos">Para quem</a><a href="#duvidas">Dúvidas</a></nav>
        <div className="landing-nav-actions"><button className="landing-install-top" type="button" onClick={() => void installFromTop()} aria-label="Instalar Clareia na tela inicial"><Download size={15}/>Instalar app</button><a className="landing-login-link" href="#acesso" onClick={() => setMode('login')}>Já tenho acesso</a><button className="landing-nav-cta" type="button" onClick={() => startTrial()} >Quero testar grátis<ArrowRight size={15}/></button></div>
      </div>
    </header>

    <main className="landing-main">
      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="landing-eyebrow"><Sparkles size={14}/> CLAREZA PARA SUA VIDA PF OU SEU CAIXA MEI</span>
          <h1>Chega de descobrir no fim do mês <span>para onde foi seu dinheiro.</span></h1>
          <p className="landing-hero-lead">Com a Central de Inteligência Clareia, você acompanha o que já gastou, entende o que ainda cabe no seu plano e recebe orientação para ajustar a rota antes que a conta aperte.</p>
          <div className="landing-hero-actions"><button type="button" className="landing-primary-cta" onClick={() => startTrial()}><Sparkles size={17}/> Quero testar grátis por 7 dias <ArrowRight size={17}/></button><a href="#como-funciona" className="landing-text-cta">Ver como a Central me orienta <ArrowUpRight size={15}/></a></div>
          <div className="landing-trust-note"><ShieldCheck size={17}/><span>7 dias para experimentar. Sem cartão e sem cobrança automática.</span></div>
          <div className="landing-hero-proof"><span><CheckCircle2 size={15}/> Comece sem organizar tudo de uma vez</span><span><CheckCircle2 size={15}/> Você escolhe se quer continuar</span></div>
          <div className="landing-install-explainer"><Download size={16}/><span><strong>Quer o Clareia na tela inicial?</strong> Toque em <b>Instalar app</b>. No Android, confirme a instalação. No iPhone, siga <b>Compartilhar › Adicionar à Tela de Início</b>.</span></div>
        </div>

        <div className="landing-product landing-intelligence-demo" aria-label="Demonstração interativa da Central de Inteligência Clareia">
          <div className="landing-product-top"><span className="landing-product-mark"><Sparkles size={16}/></span><div><strong>Central de Inteligência</strong><small>ORIENTAÇÃO PARA O SEU PRÓXIMO PASSO</small></div><span className="landing-live-dot"/></div>
          <p className="landing-demo-question">O que você quer entender?</p>
          <div className="landing-demo-tabs" role="group" aria-label="Escolha uma demonstração">
            <button type="button" className={demoView === 'budget' ? 'is-active' : ''} aria-pressed={demoView === 'budget'} onClick={() => setDemoView('budget')}><Target size={14}/>Meu orçamento</button>
            <button type="button" className={demoView === 'margin' ? 'is-active' : ''} aria-pressed={demoView === 'margin'} onClick={() => setDemoView('margin')}><Wallet size={14}/>Quanto cabe?</button>
            <button type="button" className={demoView === 'change' ? 'is-active' : ''} aria-pressed={demoView === 'change'} onClick={() => setDemoView('change')}><BarChart3 size={14}/>O que mudou?</button>
          </div>
          <div className="landing-demo-answer" key={demoView} aria-live="polite">
            {demoView === 'budget' && <><div className="landing-demo-answer-head"><span>ALIMENTAÇÃO · NO MÊS</span><strong>80%</strong></div><div className="landing-demo-progress"><i style={{ width: '80%' }}/></div><div className="landing-demo-metric"><strong>R$ 180</strong><span>do limite ainda disponível</span></div><p>Você já usou boa parte do valor planejado. Acompanhe os próximos gastos para seguir dentro do orçamento.</p></>}
            {demoView === 'margin' && <><div className="landing-demo-answer-head"><span>MARGEM ESTIMADA</span><Wallet size={16}/></div><div className="landing-demo-metric"><strong>Uma visão mais segura</strong></div><p>A Central considera seus registros, compromissos, metas e valor protegido para estimar o que ainda cabe antes da próxima entrada.</p></>}
            {demoView === 'change' && <><div className="landing-demo-answer-head"><span>COMPARAÇÃO DE PERÍODOS</span><BarChart3 size={16}/></div><div className="landing-demo-compare"><span><small>PERÍODO ANTERIOR</small><strong>R$ 1.040</strong></span><ArrowRight size={17}/><span><small>PERÍODO ATUAL</small><strong>R$ 1.280</strong></span></div><p>Veja onde houve mudança e decida se algum gasto merece sua atenção.</p></>}
          </div>
          <div className="landing-demo-foot"><ShieldCheck size={14}/><span>Demonstração ilustrativa. A orientação usa os dados que você registra e revisa.</span></div>
          <div className="landing-product-foot"><span><Mic size={14}/> Pergunte por voz ou texto</span><span><CheckCircle2 size={14}/> Você decide</span></div>
        </div>
      </section>

      <section className="landing-offer" aria-label="Teste grátis"><div className="landing-offer-icon"><CheckCircle2 size={20}/></div><div><span>SEU PRÓXIMO MÊS PODE COMEÇAR DIFERENTE</span><strong>Não espere a conta apertar para tomar uma decisão.</strong><p>Comece pelo próximo gasto, mantenha seu plano à vista e veja a Central te orientar. Teste por 7 dias; depois, você decide se continua.</p></div><button type="button" onClick={() => startTrial()}>Quero começar agora <ArrowRight size={16}/></button></section>

      <section className="landing-intelligence-band" aria-labelledby="landing-intelligence-title">
        <div className="landing-intelligence-glow" aria-hidden="true" />
        <div className="landing-intelligence-copy"><span className="landing-eyebrow"><Sparkles size={14}/> NÃO É SÓ ANOTAR. É SABER O QUE FAZER DEPOIS.</span><h2 id="landing-intelligence-title">Antes de gastar, saiba se isso cabe nos seus planos.</h2><p>A Central cruza seus registros, compromissos e metas para mostrar o que merece atenção e ajudar você a escolher: seguir, ajustar ou guardar. As estimativas dependem dos dados que você mantém atualizados.</p><button type="button" onClick={() => startTrial()}>Quero tomar decisões com clareza <ArrowRight size={16}/></button></div>
        <div className="landing-intelligence-steps"><article><span>01</span><div><strong>Veja seu mês como ele está</strong><p>Entradas, gastos e contas que já estão no caminho.</p></div></article><article><span>02</span><div><strong>Perceba o desvio antes da surpresa</strong><p>Acompanhe limites e mudanças com base no que registrou.</p></div></article><article><span>03</span><div><strong>Escolha o próximo passo</strong><p>Segure um gasto, ajuste o plano ou avance na sua meta.</p></div></article></div>
      </section>

      <section id="como-funciona" className="landing-section landing-how">
        <div className="landing-section-heading"><span className="landing-eyebrow">NÃO DEIXE PARA ENTENDER SÓ DEPOIS</span><h2>Acompanhe agora. Ajuste antes que o mês aperte.</h2><p>Registre, confira e acompanhe com passos simples. Quanto mais atualizados seus dados, mais contexto a Central tem para orientar.</p></div>
        <div className="landing-feature-grid">
          <article className="landing-feature"><span className="landing-feature-number">01</span><span className="landing-feature-icon"><Mic size={20}/></span><h3>Registre o gasto enquanto ele ainda está fresco</h3><p>Diga ou digite o que pagou. Confira os detalhes e confirme em poucos passos.</p><span className="landing-feature-tag">Comece com uma frase</span></article>
          <article className="landing-feature"><span className="landing-feature-number">02</span><span className="landing-feature-icon"><BarChart3 size={20}/></span><h3>Importe o extrato e confira cada movimento</h3><p>Envie um extrato bancário em PDF com texto selecionável. Revise data, valor e tipo; os formatos variam entre bancos, então você confirma tudo antes de salvar.</p><span className="landing-feature-tag">Leitura no seu aparelho</span></article>
          <article className="landing-feature"><span className="landing-feature-number">03</span><span className="landing-feature-icon"><Target size={20}/></span><h3>Veja quais contas ainda vêm pela frente</h3><p>Anote vencimentos e compromissos para saber o que ainda precisa sair do caixa.</p><span className="landing-feature-tag">Veja o que vem pela frente</span></article>
          <article className="landing-feature"><span className="landing-feature-number">04</span><span className="landing-feature-icon"><Wallet size={20}/></span><h3>Transforme a vontade de guardar em uma meta</h3><p>Defina uma meta e acompanhe o valor reservado para dar um passo possível, mês a mês.</p><span className="landing-feature-tag">Uma meta de cada vez</span></article>
          <article className="landing-feature"><span className="landing-feature-number">05</span><span className="landing-feature-icon"><Building2 size={20}/></span><h3>Separe as contas do negócio das pessoais</h3><p>Acompanhe o MEI e sua vida pessoal em espaços separados, cada um com seus próprios dados.</p><span className="landing-feature-tag">PF e MEI separados</span></article>
          <article className="landing-feature"><span className="landing-feature-number">06</span><span className="landing-feature-icon"><Sparkles size={20}/></span><h3>Descubra o que mudou de um mês para o outro</h3><p>Compare seus registros entre períodos e identifique mudanças que podem merecer sua atenção.</p><span className="landing-feature-tag">Orientação com base nos seus registros</span></article>
        </div>
      </section>

      <section id="fatura-pdf" className="landing-statement">
        <div className="landing-statement-copy">
          <span className="landing-eyebrow"><FileText size={14}/> MENOS DIGITAÇÃO, MAIS CONTROLE SOBRE A FATURA</span>
          <h2>Sua fatura organizada para você revisar com calma.</h2>
          <p>Cadastre o cartão e envie um PDF compatível. O Clareia prepara uma lista de possíveis compras; você confere e corrige cada item antes de importar.</p>
          <ul className="landing-statement-benefits">
            <li><CheckCircle2 size={17}/> Veja as compras organizadas antes de confirmar</li>
            <li><CheckCircle2 size={17}/> Confira valores, datas e categorias com calma</li>
            <li><ShieldCheck size={17}/> O PDF é lido no seu aparelho e não é armazenado pelo Clareia</li>
          </ul>
          <p className="landing-statement-limit">Funciona com PDFs que têm texto selecionável, de até 15 MB e 40 páginas. Faturas digitalizadas podem não ser reconhecidas.</p>
          <button type="button" className="landing-primary-cta" onClick={() => startTrial()}><FileText size={17}/> Quero simplificar minha fatura <ArrowRight size={17}/></button>
          <span className="landing-statement-reassurance">Seu teste começa aqui. Sem cartão e sem cobrança automática.</span>
        </div>
        <div className="landing-statement-preview" aria-label="Exemplo ilustrativo da revisão de uma fatura">
          <div className="landing-statement-paper">
            <div className="landing-statement-paper-head"><span className="landing-statement-file-icon"><FileText size={19}/></span><span><strong>Fatura-cartao.pdf</strong><small>PRÉVIA ILUSTRATIVA · REVISÃO ANTES DE IMPORTAR</small></span><CheckCircle2 size={18}/></div>
            <div className="landing-statement-total"><span>Compras identificadas</span><strong>Confira cada lançamento</strong></div>
            <div className="landing-statement-row"><span><b>Mercado Central</b><small>12 mai · Alimentação</small></span><strong>R$ 186,40</strong><Check size={16}/></div>
            <div className="landing-statement-row"><span><b>Farmácia Saúde</b><small>14 mai · Saúde</small></span><strong>R$ 72,90</strong><Check size={16}/></div>
            <div className="landing-statement-row"><span><b>Loja Casa & Cia</b><small>Parcela 2 de 4 · revisar</small></span><strong>R$ 119,90</strong><Check size={16}/></div>
            <div className="landing-statement-review"><ShieldCheck size={16}/><span>Você confere os dados antes de salvar. Nada entra automaticamente.</span></div>
            <div className="landing-statement-confirm">Revisar e importar lançamentos <ArrowRight size={14}/></div>
          </div>
        </div>
      </section>

      <section className="landing-voice-band">
        <div className="landing-voice-orb"><Mic size={27}/></div><div><span className="landing-eyebrow">CADA GASTO ESQUECIDO VIRA UMA SURPRESA DEPOIS</span><h2>Registre em segundos e não deixe o mês escapar da sua vista.</h2><p>Diga “paguei 48 reais no mercado com Pix”. O Clareia prepara o registro para você revisar e confirmar na hora.</p></div><button type="button" onClick={() => startTrial()}>Quero parar de esquecer gastos <ArrowRight size={16}/></button>
      </section>

      <section id="planos" className="landing-section landing-plans">
        <div className="landing-section-heading"><span className="landing-eyebrow">TESTE POR 7 DIAS. DECIDA COM A EXPERIÊNCIA.</span><h2>Escolha seu espaço e comece a colocar o dinheiro no rumo.</h2><p>Comece sem cartão e sem cobrança automática. Depois do teste, continue com PF por R$ 19,90/mês ou MEI por R$ 29,90/mês — você escolhe.</p></div>
        <div className="landing-plan-grid">
          <article className="landing-plan-card"><div className="landing-plan-icon"><Wallet size={21}/></div><span className="landing-plan-label">PESSOA FÍSICA</span><h3>Tenha mais clareza sobre sua vida financeira</h3><div className="landing-plan-price"><strong>R$ 19,90</strong><span>/ mês após o teste</span></div><p>Acompanhe renda, despesas, contas, cartão e metas para decidir com mais clareza como usar seu dinheiro.</p><ul><li><Check size={15}/> Receitas e despesas pessoais</li><li><Check size={15}/> Metas mensais e reserva</li><li><Check size={15}/> Comparações e próximos passos</li></ul><button type="button" className="landing-plan-cta" onClick={() => startTrial('pf')}>Testar PF grátis por 7 dias <ArrowRight size={15}/></button></article>
          <article className="landing-plan-card landing-plan-mei"><div className="landing-plan-icon"><Building2 size={21}/></div><span className="landing-plan-label">MEI</span><h3>Cuide do caixa do seu negócio com mais clareza</h3><div className="landing-plan-price"><strong>R$ 29,90</strong><span>/ mês após o teste</span></div><p>Acompanhe entradas, despesas e compromissos do negócio, mantendo o financeiro pessoal em outro espaço.</p><ul><li><Check size={15}/> Receitas e despesas do MEI</li><li><Check size={15}/> Contas, cartões e compromissos</li><li><Check size={15}/> Visão do caixa e orientação</li></ul><button type="button" className="landing-plan-cta" onClick={() => startTrial('mei')}>Testar MEI grátis por 7 dias <ArrowRight size={15}/></button></article>
        </div>
        <p className="landing-plan-footnote"><LockKeyhole size={14}/> O teste não solicita cartão e não gera cobrança automática. Ao final, escolha se deseja assinar; seus dados permanecem salvos.</p>
      </section>

      <section className="landing-final-cta"><span className="landing-eyebrow">SEU PRÓXIMO MÊS COMEÇA COM UMA DECISÃO</span><h2>Descubra o que muda quando você para de decidir no escuro.</h2><p>Experimente o Clareia por 7 dias. Sem cartão. Sem cobrança automática. Se fizer sentido, você continua; se não, para por ali.</p><button type="button" className="landing-primary-cta" onClick={() => startTrial()}><Sparkles size={17}/> Quero testar o Clareia grátis <ArrowRight size={17}/></button></section>

      <section id="duvidas" className="landing-faq"><div className="landing-section-heading"><span className="landing-eyebrow">ANTES DE COMEÇAR</span><h2>O que você precisa saber para começar.</h2></div><div className="landing-faq-grid"><details><summary>Como funciona o teste grátis?</summary><p>São 7 dias após o primeiro acesso, sem informar cartão. No fim, você escolhe se quer assinar; não há cobrança automática.</p></details><details><summary>Preciso preencher tudo de uma vez?</summary><p>Não. Você pode começar pelo que já sabe e completar as informações aos poucos. A Central mostra a próxima etapa sugerida.</p></details><details><summary>O áudio substitui minha revisão?</summary><p>Não. A fala vira um rascunho para você conferir e confirmar antes de salvar.</p></details><details><summary>O assistente acessa ou movimenta minha conta bancária?</summary><p>Não. O Clareia acompanha os dados que você registra, compara períodos e sugere próximos passos. Você revisa os lançamentos e decide o que fazer.</p></details><details><summary>Pessoa física e MEI ficam misturados?</summary><p>Não. Cada perfil tem um acesso e um conjunto de dados separado.</p></details><details><summary>O Clareia guarda minha gravação?</summary><p>O Clareia não armazena o áudio. O reconhecimento de voz depende do navegador e pode usar um serviço externo para transcrever.</p></details></div></section>

      <section id="acesso" className="landing-access">
        <div className="landing-access-intro"><span className="landing-eyebrow">COMECE HOJE. DECIDA DEPOIS.</span><h2>Seu teste grátis está a um cadastro de distância.</h2><p>Escolha PF ou MEI, crie sua conta e experimente a Central de Inteligência por 7 dias. Sem cartão e sem cobrança automática.</p><div className="landing-access-note"><ShieldCheck size={18}/><span>Ao fim do teste, você escolhe se quer assinar. PF R$ 19,90/mês · MEI R$ 29,90/mês.</span></div></div>
        <div className="landing-auth-card">
          <div className="landing-auth-heading"><span>ACESSO CLAREIA</span><h3>{mode === 'signup' ? 'Seu teste começa aqui.' : 'Bem-vindo ao seu próximo passo.'}</h3><p>Escolha o perfil que quer organizar primeiro.</p></div>
          <div className="profile-choices" role="group" aria-label="Tipo de acesso">
            <button type="button" aria-pressed={profile === 'pf'} className={profile === 'pf' ? 'selected' : ''} onClick={() => choose('pf')}><span className="profile-choice-icon"><Wallet size={20}/></span><strong>Pessoa física</strong><small>Minha vida pessoal</small>{profile === 'pf' && <Check size={14} className="profile-check"/>}</button>
            <button type="button" aria-pressed={profile === 'mei'} className={profile === 'mei' ? 'selected' : ''} onClick={() => choose('mei')}><span className="profile-choice-icon"><Building2 size={20}/></span><strong>MEI</strong><small>Meu negócio</small>{profile === 'mei' && <Check size={14} className="profile-check"/>}</button>
          </div>
          <form id="account-auth-form" className="account-auth-form" onSubmit={submitAccount}>
            {mode === 'signup' && <label>Como podemos chamar você?<input type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required/></label>}
            <label>E-mail<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required/></label>
            <label>Senha<div className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} minLength={8} maxLength={128} required/><button type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
            {mode === 'signup' && <label>Confirme a senha<div className="password-field"><input type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} minLength={8} maxLength={128} required/></div></label>}
            {error && <p role="alert" className="login-error">{error}</p>}
            <button className="button primary login-submit" disabled={busy}>{busy ? 'Aguarde…' : mode === 'signup' ? `Criar minha conta ${profile === 'mei' ? 'MEI' : 'PF'} grátis` : `Entrar como ${profileName}`}<ArrowRight size={18}/></button>
          </form>
          <button className="auth-mode-toggle" type="button" onClick={() => {setMode(mode === 'signup' ? 'login' : 'signup');setError('');}}>{mode === 'signup' ? 'Já tem uma conta? Entrar' : 'Ainda não tem conta? Testar grátis por 7 dias'}</button>
          {mode === 'login' && <button className="auth-mode-toggle recovery-toggle" type="button" onClick={() => {setRecoveryOpen(!recoveryOpen);setRecoveryEmail(email);setRecoveryMessage('');setRecoveryError('');}}>Esqueceu sua senha?</button>}
          {mode === 'login' && recoveryOpen && <form className="account-auth-form recovery-form" onSubmit={requestRecovery}>
            <h4>Recuperar acesso</h4>
            <p>Informe o e-mail da conta. A recuperação respeita o acesso PF ou MEI cadastrado.</p>
            <label>E-mail da conta<input type="email" autoComplete="email" value={recoveryEmail} onChange={event => setRecoveryEmail(event.target.value)} maxLength={254} required/></label>
            {recoveryError && <p role="alert" className="login-error">{recoveryError}</p>}
            {recoveryMessage && <p role="status" className="recovery-status">{recoveryMessage} <a href="/suporte">Abrir suporte</a></p>}
            <button className="button secondary login-submit" disabled={recoveryBusy}>{recoveryBusy ? 'Registrando pedido…' : 'Solicitar recuperação'}</button>
          </form>}
          {mode === 'signup' && <p className="test-access-note">Teste grátis por 7 dias, sem cartão e sem cobrança automática. No fim, você escolhe se quer assinar.</p>}
          <div className="login-note"><LockKeyhole size={16}/><p>Para usar PF e MEI separadamente, cada perfil precisa de sua própria conta.</p></div>
        </div>
      </section>
      <div className="landing-install"><InstallAppCard prompt={installPrompt} onPromptUsed={onInstallUsed} variant="login"/></div>
    </main>
    <footer className="landing-footer"><a className="landing-brand" href="#inicio"><span><Compass size={18}/></span>clareia<span className="landing-brand-dot">.</span></a><p>Mais clareza para cuidar do que é seu. <a className="landing-privacy-link" href="/privacidade">Privacidade</a> · <a className="landing-privacy-link" href="/suporte">Suporte</a></p><a href="#acesso">Acessar o Clareia <ArrowUpRight size={14}/></a></footer>
  </div>;
}
