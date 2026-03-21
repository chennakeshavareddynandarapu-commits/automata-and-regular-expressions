/**
 * Automata Theory Visualizer Logic
 * Handles NFA to DFA and ε-NFA to NFA conversion
 */

class AutomataVisualizer {
    constructor() {
        this.input = {
            states: [],
            alphabet: [],
            transitions: {},
            startState: '',
            finalStates: []
        };
        this.output = {
            states: [],
            transitions: {},
            startState: null,
            finalStates: []
        };

        this.currentMode = 'nfa-dfa'; // 'nfa-dfa' or 'enfa-nfa'
        this.inputCy = null;
        this.outputCy = null;
        this.conversionGenerator = null;
        this.isPlaying = false;
        this.playInterval = null;
        this.steps = [];
        this.currentStepIndex = -1;
        this.isDone = false;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initCytoscape();
    }

    setupEventListeners() {
        document.getElementById('visualizeInput').addEventListener('click', () => this.handleVisualizeInput());
        document.getElementById('startConversion').addEventListener('click', () => this.handleStartConversion());
        document.getElementById('nextStep').addEventListener('click', () => this.nextStep());
        document.getElementById('prevStep').addEventListener('click', () => this.prevStep());
        document.getElementById('playPause').addEventListener('click', () => this.togglePlay());
        document.getElementById('loadExample').addEventListener('click', () => this.loadExample());
        document.getElementById('clearAll').addEventListener('click', () => this.clearAll());
        document.getElementById('backToMenu').addEventListener('click', () => this.showMenu());
        document.getElementById('fastForward').addEventListener('click', () => this.fastForward());

        // Add keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (document.getElementById('conversion-page').classList.contains('hidden')) return;
            if (e.key === 'ArrowRight') this.nextStep();
            if (e.key === 'ArrowLeft') this.prevStep();
            if (e.key === ' ') {
                e.preventDefault();
                this.togglePlay();
            }
        });
    }

    showMenu() {
        document.getElementById('menu-page').classList.remove('hidden');
        document.getElementById('conversion-page').classList.add('hidden');
        this.stopPlay();
    }

    showConversion(mode) {
        this.currentMode = mode;
        document.getElementById('menu-page').classList.add('hidden');
        document.getElementById('conversion-page').classList.remove('hidden');

        // Update UI Text
        let title = '';
        let subtitle = '';
        let inputLabel = '';
        let outputLabel = '';
        let inputHeader = 'Input Automata';

        if (mode === 'nfa-dfa') {
            title = 'NFA to DFA';
            subtitle = 'Subset Construction Algorithm';
            inputLabel = 'NFA (Input)';
            outputLabel = 'DFA (Output)';
            document.getElementById('automata-inputs').classList.remove('hidden');
            document.getElementById('regex-inputs').classList.add('hidden');
            document.getElementById('visualizeInput').innerText = 'Visualize Input';
            document.getElementById('inputCard').classList.remove('hidden');
            document.querySelector('.viz-container').style.gridTemplateColumns = '1fr 1fr';
        } else if (mode === 'enfa-nfa') {
            title = 'ε-NFA to NFA';
            subtitle = 'Epsilon Transition Removal';
            inputLabel = 'ε-NFA (Input)';
            outputLabel = 'NFA (Result)';
            document.getElementById('automata-inputs').classList.remove('hidden');
            document.getElementById('regex-inputs').classList.add('hidden');
            document.getElementById('visualizeInput').innerText = 'Visualize Input';
            document.getElementById('inputCard').classList.remove('hidden');
            document.querySelector('.viz-container').style.gridTemplateColumns = '1fr 1fr';
        } else if (mode === 'regex-nfa') {
            title = 'Regex to NFA';
            subtitle = "Thompson's Construction Algorithm";
            outputLabel = 'NFA Construction';
            inputHeader = 'Regular Expression';
            document.getElementById('automata-inputs').classList.add('hidden');
            document.getElementById('regex-inputs').classList.remove('hidden');
            document.getElementById('visualizeInput').innerText = 'Prepare Algorithm';
            document.getElementById('inputCard').classList.add('hidden');
            document.querySelector('.viz-container').style.gridTemplateColumns = '1fr';
        }

        document.getElementById('convTitle').innerText = title;
        document.getElementById('convSubtitle').innerText = subtitle;
        document.getElementById('inputTitle').innerText = inputLabel;
        document.getElementById('outputTitle').innerText = outputLabel;
        document.getElementById('inputHeaderTitle').innerText = inputHeader;

        // Ensure Cytoscape knows the containers are now visible
        setTimeout(() => {
            this.inputCy.resize();
            this.outputCy.resize();
            this.clearAll();
            this.loadExample();
        }, 50);
    }

    initCytoscape() {
        const style = [
            {
                selector: 'node',
                style: {
                    'background-color': '#475569',
                    'label': 'data(label)',
                    'color': '#fff',
                    'text-valign': 'center',
                    'text-halign': 'center',
                    'font-family': 'Inter',
                    'width': 50,
                    'height': 50,
                    'border-width': 2,
                    'border-color': '#94a3b8'
                }
            },
            {
                selector: 'node.start',
                style: {
                    'border-width': 4,
                    'border-color': '#fbbf24'
                }
            },
            {
                selector: 'node.final',
                style: {
                    'border-width': 4,
                    'border-color': '#10b981',
                    'background-color': '#064e3b'
                }
            },
            {
                selector: 'node.highlight',
                style: {
                    'background-color': '#38bdf8',
                    'line-color': '#38bdf8',
                    'target-arrow-color': '#38bdf8'
                }
            },
            {
                selector: 'edge',
                style: {
                    'width': 2,
                    'line-color': '#64748b',
                    'target-arrow-color': '#64748b',
                    'target-arrow-shape': 'triangle',
                    'curve-style': 'bezier',
                    'label': 'data(label)',
                    'font-size': '12px',
                    'color': '#cbd5e1',
                    'text-margin-y': -10,
                    'edge-text-rotation': 'autorotate'
                }
            }
        ];

        this.inputCy = cytoscape({
            container: document.getElementById('input-cy'),
            style: style
        });

        this.outputCy = cytoscape({
            container: document.getElementById('output-cy'),
            style: style
        });
    }

    parseInput() {
        const statesStr = document.getElementById('states').value;
        const alphabetStr = document.getElementById('alphabet').value;
        const startState = document.getElementById('startState').value.trim();
        const finalStatesStr = document.getElementById('finalStates').value;
        const transitionsStr = document.getElementById('transitions').value;

        if (!statesStr || !startState) {
            alert('Please provide at least states and a start state.');
            return false;
        }

        this.input.states = statesStr.split(',').map(s => s.trim()).filter(s => s);
        this.input.alphabet = alphabetStr.split(',').map(s => s.trim()).filter(s => s);
        this.input.startState = startState;
        this.input.finalStates = finalStatesStr.split(',').map(s => s.trim()).filter(s => s);

        // Auto-add start state to states if missing
        if (!this.input.states.includes(this.input.startState)) {
            this.input.states.push(this.input.startState);
            document.getElementById('states').value = this.input.states.join(', ');
        }

        this.input.transitions = {};
        this.input.states.forEach(s => this.input.transitions[s] = {});

        transitionsStr.split('\n').forEach(line => {
            const parts = line.split(',').map(p => p.trim());
            if (parts.length === 3) {
                const [from, symbol, to] = parts;

                // Add states if they appear in transitions but not in states list
                if (!this.input.states.includes(from)) {
                    this.input.states.push(from);
                    this.input.transitions[from] = {};
                }
                if (!this.input.states.includes(to)) {
                    this.input.states.push(to);
                    this.input.transitions[to] = {};
                }

                const sym = (symbol === 'ε' || symbol === 'e' || symbol.toLowerCase() === 'epsilon') ? 'ε' : symbol;

                // Add symbol to alphabet if missing
                if (sym !== 'ε' && !this.input.alphabet.includes(sym)) {
                    this.input.alphabet.push(sym);
                }

                if (!this.input.transitions[from][sym]) {
                    this.input.transitions[from][sym] = [];
                }
                this.input.transitions[from][sym].push(to);
            }
        });

        // Update alphabet input field if it changed
        document.getElementById('alphabet').value = this.input.alphabet.join(', ');
        document.getElementById('states').value = this.input.states.join(', ');

        return true;
    }

    handleVisualizeInput() {
        if (this.currentMode === 'regex-nfa') {
            const regex = document.getElementById('regex').value.trim();
            if (!regex) {
                alert('Please enter a regular expression.');
                return;
            }
            this.addStepMessage('Info', `Regex "${regex}" accepted. Ready for conversion.`);
            document.getElementById('startConversion').disabled = false;
            return;
        }

        if (!this.parseInput()) return;

        const elements = [];
        this.input.states.forEach(s => {
            let classes = '';
            if (s === this.input.startState) classes += 'start ';
            if (this.input.finalStates.includes(s)) classes += 'final';
            elements.push({ data: { id: s, label: s }, classes });
        });

        const edges = {};
        this.input.states.forEach(from => {
            const stateTransitions = this.input.transitions[from] || {};
            Object.keys(stateTransitions).forEach(symbol => {
                stateTransitions[symbol].forEach(to => {
                    const edgeId = `${from}-${to}`;
                    if (!edges[edgeId]) {
                        edges[edgeId] = { source: from, target: to, symbols: new Set() };
                    }
                    edges[edgeId].symbols.add(symbol);
                });
            });
        });

        Object.values(edges).forEach(edge => {
            const label = Array.from(edge.symbols).sort().join(', ');
            elements.push({ data: { id: edge.id || `${edge.source}-${edge.target}`, source: edge.source, target: edge.target, label } });
        });

        this.inputCy.elements().remove();
        this.inputCy.add(elements);
        this.inputCy.layout({ name: 'cose', padding: 20 }).run();

        document.getElementById('startConversion').disabled = false;
        this.addStepMessage('Info', 'Input visualized. Ready for conversion.');
    }

    getStateId(stateArray) {
        if (!Array.isArray(stateArray)) return stateArray;
        return stateArray.slice().sort().join('_') || 'empty';
    }

    epsilonClosure(states) {
        let stack = Array.isArray(states) ? [...states] : [states];
        let closure = new Set(stack);

        while (stack.length > 0) {
            let state = stack.pop();
            if (!this.input.transitions[state]) continue;
            let epsilonStates = this.input.transitions[state]['ε'] || [];
            epsilonStates.forEach(nextState => {
                if (!closure.has(nextState)) {
                    closure.add(nextState);
                    stack.push(nextState);
                }
            });
        }
        return Array.from(closure).sort();
    }

    move(states, symbol) {
        let result = new Set();
        const stateList = Array.isArray(states) ? states : [states];
        stateList.forEach(state => {
            if (this.input.transitions[state]) {
                let nextStates = this.input.transitions[state][symbol] || [];
                nextStates.forEach(s => result.add(s));
            }
        });
        return Array.from(result);
    }

    /**
     * NFA to DFA Conversion Generator
     */
    *nfaToDfaGenerator() {
        const dfaStates = [];
        const startClosure = this.epsilonClosure([this.input.startState]);

        yield {
            type: 'INIT',
            state: startClosure,
            message: `Starting conversion. ε-closure of start state {${this.input.startState}} is <strong>{${startClosure.join(', ')}}</strong>`
        };

        const queue = [startClosure];
        dfaStates.push(startClosure);

        while (queue.length > 0) {
            const current = queue.shift();
            const currentId = this.getStateId(current);

            yield {
                type: 'PROCESSING_STATE',
                state: current,
                message: `Exploring transitions from state <strong>{${current.join(', ')}}</strong>`
            };

            const targetGroups = {}; // nextId -> { closure, symbols: [] }

            for (const symbol of this.input.alphabet) {
                if (symbol === 'ε') continue;
                const moved = this.move(current, symbol);
                const nextClosure = this.epsilonClosure(moved);
                if (nextClosure.length === 0) continue;

                const nextId = this.getStateId(nextClosure);
                if (!targetGroups[nextId]) {
                    targetGroups[nextId] = { closure: nextClosure, symbols: [] };
                }
                targetGroups[nextId].symbols.push(symbol);
            }

            for (const nextId in targetGroups) {
                const group = targetGroups[nextId];
                let isNew = false;
                if (!dfaStates.some(s => this.getStateId(s) === nextId)) {
                    dfaStates.push(group.closure);
                    queue.push(group.closure);
                    isNew = true;
                }

                yield {
                    type: 'TRANSITION',
                    from: current,
                    symbols: group.symbols,
                    to: group.closure,
                    isNew: isNew,
                    message: `On <strong>${group.symbols.join(', ')}</strong>: ε-closure of destinations is <strong>{${group.closure.join(', ')}}</strong>.`
                };
            }
        }
        yield { type: 'DONE', message: 'DFA construction complete!' };
    }

    /**
     * ε-NFA to NFA Conversion Generator
     */
    *enfaToNfaGenerator() {
        yield {
            type: 'INIT',
            message: 'Starting ε-removal. For each state, we compute its ε-closure and new transitions.'
        };

        for (const state of this.input.states) {
            const closure = this.epsilonClosure([state]);

            yield {
                type: 'PROCESSING_STATE',
                state: [state],
                message: `Computing transitions for state <strong>${state}</strong>. ε-closure(s) = {${closure.join(', ')}}`
            };

            // New Final States: if ε-closure contains an original final state
            const isFinal = closure.some(s => this.input.finalStates.includes(s));
            if (isFinal) {
                yield {
                    type: 'INFO',
                    message: `State <strong>${state}</strong> becomes a final state because its ε-closure contains original final state(s).`
                };
            }

            const targetGroups = {}; // targetState -> symbols[]

            for (const symbol of this.input.alphabet) {
                if (symbol === 'ε') continue;

                // δ'(q, a) = E(δ(E(q), a)) 
                const moved = this.move(closure, symbol);
                const reachable = this.epsilonClosure(moved);

                reachable.forEach(r => {
                    if (!targetGroups[r]) targetGroups[r] = [];
                    targetGroups[r].push(symbol);
                });
            }

            for (const targetState in targetGroups) {
                const symbols = Array.from(new Set(targetGroups[targetState])).sort();
                yield {
                    type: 'TRANSITION',
                    from: state,
                    symbols: symbols,
                    to: [targetState],
                    message: `δ'(${state}, {${symbols.join(',')}}) contains <strong>${targetState}</strong>`
                };
            }
        }

        yield { type: 'DONE', message: 'ε-NFA to NFA conversion complete!' };
    }

    /**
     * Thompson's Construction Algorithm Generator
     */
    *regexToNfaGenerator(regex) {
        yield { type: 'INIT', message: `Starting Thompson's Construction for regex: <strong>${regex}</strong>` };

        // 1. Insert explicit concatenation dots
        const formatted = this.insertExplicitConcat(regex);
        yield { type: 'INFO', message: `Step 1: Insert explicit concatenation dots: <strong>${formatted}</strong>` };

        // 2. Convert to postfix
        const postfix = this.regexToPostfix(formatted);
        yield { type: 'INFO', message: `Step 2: Convert to postfix notation: <strong>${postfix}</strong>` };

        // 3. Build NFA using Thompson's Construction
        const stack = [];
        let stateCount = 0;

        const createNode = () => `S${stateCount++}`;

        for (const char of postfix) {
            if (char === '*') {
                const nfa = stack.pop();
                const start = createNode();
                const end = createNode();

                const transitions = { ...nfa.transitions };
                if (!transitions[start]) transitions[start] = {};
                if (!transitions[end]) transitions[end] = {};
                if (!transitions[nfa.end]) transitions[nfa.end] = {};

                // New start to old start
                if (!transitions[start]['ε']) transitions[start]['ε'] = [];
                transitions[start]['ε'].push(nfa.start);

                // New start to new end (skip)
                transitions[start]['ε'].push(end);

                // Old end to old start (loop)
                if (!transitions[nfa.end]['ε']) transitions[nfa.end]['ε'] = [];
                transitions[nfa.end]['ε'].push(nfa.start);

                // Old end to new end
                transitions[nfa.end]['ε'].push(end);

                stack.push({ start, end, transitions });
                yield {
                    type: 'TRANSITION',
                    message: `Apply <strong>Kleene Star (*)</strong> to the last fragment.`,
                    from: nfa.end, symbols: ['ε'], to: [nfa.start, end],
                    nfa: { states: Object.keys(transitions), transitions, start, final: [end] }
                };
            } else if (char === '|') {
                const b = stack.pop();
                const a = stack.pop();
                const start = createNode();
                const end = createNode();

                const transitions = { ...a.transitions, ...b.transitions };
                if (!transitions[start]) transitions[start] = {};
                if (!transitions[end]) transitions[end] = {};
                if (!transitions[a.end]) transitions[a.end] = {};
                if (!transitions[b.end]) transitions[b.end] = {};

                if (!transitions[start]['ε']) transitions[start]['ε'] = [];
                transitions[start]['ε'].push(a.start);
                transitions[start]['ε'].push(b.start);

                if (!transitions[a.end]['ε']) transitions[a.end]['ε'] = [];
                transitions[a.end]['ε'].push(end);

                if (!transitions[b.end]['ε']) transitions[b.end]['ε'] = [];
                transitions[b.end]['ε'].push(end);

                stack.push({ start, end, transitions });
                yield {
                    type: 'TRANSITION',
                    message: `Apply <strong>Union (|)</strong> between two fragments.`,
                    from: start, symbols: ['ε'], to: [a.start, b.start],
                    nfa: { states: Object.keys(transitions), transitions, start, final: [end] }
                };
            } else if (char === '.') {
                const b = stack.pop();
                const a = stack.pop();

                const transitions = { ...a.transitions, ...b.transitions };
                if (!transitions[a.end]) transitions[a.end] = {};
                if (!transitions[a.end]['ε']) transitions[a.end]['ε'] = [];
                transitions[a.end]['ε'].push(b.start);

                stack.push({ start: a.start, end: b.end, transitions });
                yield {
                    type: 'TRANSITION',
                    message: `Apply <strong>Concatenation (.)</strong> between two fragments.`,
                    from: a.end, symbols: ['ε'], to: [b.start],
                    nfa: { states: Object.keys(transitions), transitions, start: a.start, final: [b.end] }
                };
            } else {
                // Literal
                const start = createNode();
                const end = createNode();
                const transitions = { [start]: { [char]: [end] }, [end]: {} };
                stack.push({ start, end, transitions });
                yield {
                    type: 'TRANSITION',
                    message: `Create basic NFA for literal <strong>'${char}'</strong>`,
                    from: start, symbols: [char], to: [end],
                    nfa: { states: [start, end], transitions, start, final: [end] }
                };
            }

            // After each operator/literal, we update the output visualization
            const currentNfa = stack[stack.length - 1];
            this.input.states = Object.keys(currentNfa.transitions);
            this.input.startState = currentNfa.start;
            this.input.finalStates = [currentNfa.end];
            this.input.transitions = currentNfa.transitions;
        }

        const finalNfa = stack.pop();
        this.input.states = Object.keys(finalNfa.transitions);
        this.input.startState = finalNfa.start;
        this.input.finalStates = [finalNfa.end];
        this.input.transitions = finalNfa.transitions;

        yield { type: 'DONE', message: 'NFA construction from regex complete!' };
    }

    insertExplicitConcat(regex) {
        let output = '';
        for (let i = 0; i < regex.length; i++) {
            const token = regex[i];
            output += token;
            if (token === '(' || token === '|') continue;
            if (i < regex.length - 1) {
                const next = regex[i + 1];
                if (next === '*' || next === '|' || next === ')') continue;
                output += '.';
            }
        }
        return output;
    }

    regexToPostfix(regex) {
        const precedence = { '*': 3, '.': 2, '|': 1 };
        const stack = [];
        let postfix = '';

        for (const char of regex) {
            if (char === '(') {
                stack.push(char);
            } else if (char === ')') {
                while (stack.length > 0 && stack[stack.length - 1] !== '(') {
                    postfix += stack.pop();
                }
                stack.pop();
            } else if (precedence[char]) {
                while (stack.length > 0 && precedence[stack[stack.length - 1]] >= precedence[char]) {
                    postfix += stack.pop();
                }
                stack.push(char);
            } else {
                postfix += char;
            }
        }

        while (stack.length > 0) {
            postfix += stack.pop();
        }

        return postfix;
    }

    handleStartConversion() {
        document.getElementById('vizOverlay').classList.add('hidden');
        document.getElementById('stepsList').innerHTML = '';
        this.steps = [];
        this.currentStepIndex = -1;
        this.isDone = false;
        this.outputCy.elements().remove();

        if (this.currentMode === 'nfa-dfa') {
            this.conversionGenerator = this.nfaToDfaGenerator();
        } else if (this.currentMode === 'enfa-nfa') {
            this.conversionGenerator = this.enfaToNfaGenerator();
        } else if (this.currentMode === 'regex-nfa') {
            const regex = document.getElementById('regex').value.trim();
            this.conversionGenerator = this.regexToNfaGenerator(regex);
        }

        document.getElementById('nextStep').disabled = false;
        document.getElementById('playPause').disabled = false;
        document.getElementById('fastForward').disabled = false;

        // Scroll to visualization area
        document.querySelector('.visualization-area').scrollIntoView({ behavior: 'smooth' });

        this.nextStep();
    }

    nextStep() {
        // If we are in the middle of existing steps, just move forward
        if (this.currentStepIndex < this.steps.length - 1) {
            this.currentStepIndex++;
            this.rebuildVisualsToCurrentStep();
            return;
        }

        if (this.isDone) {
            this.stopPlay();
            return;
        }

        const next = this.conversionGenerator.next();
        if (!next.done) {
            this.steps.push(next.value);
            this.currentStepIndex = this.steps.length - 1;
            this.renderStep(next.value);
            this.updateStepControls();

            if (next.value.type === 'DONE') {
                this.isDone = true;
                this.stopPlay();
                confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
            }
        } else {
            this.isDone = true;
            this.stopPlay();
        }
    }

    fastForward() {
        this.stopPlay();
        while (!this.isDone) {
            const next = this.conversionGenerator.next();
            if (next.done) {
                this.isDone = true;
                break;
            }
            this.steps.push(next.value);
            if (next.value.type === 'DONE') {
                this.isDone = true;
            }
        }
        this.currentStepIndex = this.steps.length - 1;
        this.rebuildVisualsToCurrentStep();
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    }

    prevStep() {
        if (this.currentStepIndex > 0) {
            this.currentStepIndex--;
            this.rebuildVisualsToCurrentStep();
        }
    }

    rebuildVisualsToCurrentStep() {
        const stepsToRedo = this.steps.slice(0, this.currentStepIndex + 1);
        this.outputCy.elements().remove();
        document.getElementById('stepsList').innerHTML = '';
        stepsToRedo.forEach(step => this.renderStep(step, false));
        this.updateStepControls();
    }

    renderStep(step, animate = true) {
        this.addStepMessage(step.type, step.message);

        // Input Highlighting
        this.inputCy.nodes().removeClass('highlight');
        if (step.state) step.state.forEach(s => this.inputCy.getElementById(s).addClass('highlight'));

        if (this.currentMode === 'nfa-dfa') {
            this.renderDfaStep(step);
        } else if (this.currentMode === 'enfa-nfa') {
            this.renderEnfaStep(step);
        } else if (this.currentMode === 'regex-nfa') {
            this.renderRegexStep(step);
        }

        if (animate) {
            this.outputCy.layout({ name: 'cose', animate: true, animationDuration: 300 }).run();
        } else {
            this.outputCy.layout({ name: 'cose', animate: false }).run();
        }
    }

    renderDfaStep(step) {
        if (step.type === 'INIT' || (step.type === 'TRANSITION' && step.isNew)) {
            const state = step.state || step.to;
            const id = this.getStateId(state);
            const label = `{${state.join(',')}}`;
            let classes = state.some(s => this.input.finalStates.includes(s)) ? 'final' : '';
            if (step.type === 'INIT') classes += ' start';

            if (this.outputCy.getElementById(id).empty()) {
                this.outputCy.add({ data: { id, label }, classes });
            }
        }
        if (step.type === 'TRANSITION') {
            const source = this.getStateId(step.from);
            const target = this.getStateId(step.to);
            const edgeId = `${source}-${target}`;
            const symbols = step.symbols || [step.symbol];

            // Ensure nodes exist before adding edge
            if (this.outputCy.getElementById(source).empty()) {
                const label = `{${step.from.join(',')}}`;
                const classes = step.from.some(s => this.input.finalStates.includes(s)) ? 'final' : '';
                this.outputCy.add({ data: { id: source, label }, classes });
            }
            if (this.outputCy.getElementById(target).empty()) {
                const label = `{${step.to.join(',')}}`;
                const classes = step.to.some(s => this.input.finalStates.includes(s)) ? 'final' : '';
                this.outputCy.add({ data: { id: target, label }, classes });
            }

            const existingEdge = this.outputCy.getElementById(edgeId);
            if (existingEdge.empty()) {
                this.outputCy.add({ data: { id: edgeId, source, target, label: symbols.join(', ') } });
            } else {
                const currentLabels = new Set(existingEdge.data('label').split(', ').map(l => l.trim()));
                symbols.forEach(s => currentLabels.add(s));
                existingEdge.data('label', Array.from(currentLabels).sort().join(', '));
            }
        }
    }

    renderEnfaStep(step) {
        if (step.type === 'PROCESSING_STATE') {
            const state = step.state[0];
            let classes = this.input.finalStates.includes(state) ? 'final' : '';
            // For enfa-nfa, we keep individual states
            if (state === this.input.startState) classes += ' start';

            if (this.outputCy.getElementById(state).empty()) {
                this.outputCy.add({ data: { id: state, label: state }, classes });
            }
        }

        // Re-check finals after ε-closure analysis
        if (step.type === 'INFO' && step.message.includes('final state')) {
            const stateMatch = step.message.match(/<strong>(.*?)<\/strong>/);
            if (stateMatch) {
                const state = stateMatch[1];
                this.outputCy.getElementById(state).addClass('final');
            }
        }

        if (step.type === 'TRANSITION') {
            const source = step.from;
            const symbols = step.symbols || [step.symbol];

            step.to.forEach(target => {
                if (this.outputCy.getElementById(target).empty()) {
                    let classes = this.input.finalStates.includes(target) ? 'final' : '';
                    if (target === this.input.startState) classes += ' start';
                    this.outputCy.add({ data: { id: target, label: target }, classes });
                }
                const edgeId = `${source}-${target}`;
                const existingEdge = this.outputCy.getElementById(edgeId);

                if (existingEdge.empty()) {
                    this.outputCy.add({ data: { id: edgeId, source, target, label: symbols.join(', ') } });
                } else {
                    const currentLabels = new Set(existingEdge.data('label').split(', ').map(l => l.trim()));
                    symbols.forEach(s => currentLabels.add(s));
                    existingEdge.data('label', Array.from(currentLabels).sort().join(', '));
                }
            });
        }
    }

    renderRegexStep(step) {
        if (step.nfa) {
            this.outputCy.elements().remove();
            const { transitions, start, final } = step.nfa;
            const states = step.nfa.states;

            states.forEach(state => {
                if (this.outputCy.getElementById(state).empty()) {
                    let classes = final.includes(state) ? 'final' : '';
                    if (state === start) classes += ' start';
                    this.outputCy.add({ data: { id: state, label: state }, classes });
                } else {
                    const node = this.outputCy.getElementById(state);
                    if (state === start) node.addClass('start');
                    if (final.includes(state)) node.addClass('final');
                }
            });

            Object.keys(transitions).forEach(from => {
                Object.keys(transitions[from]).forEach(symbol => {
                    transitions[from][symbol].forEach(to => {
                        const edgeId = `${from}-${to}-${symbol}`;
                        if (this.outputCy.getElementById(edgeId).empty()) {
                            this.outputCy.add({ data: { id: edgeId, source: from, target: to, label: symbol } });
                        }
                    });
                });
            });
        }
    }

    addStepMessage(type, message) {
        const item = document.createElement('div');
        item.className = 'step-item active';
        item.innerHTML = `<h4>${type}</h4><p>${message}</p>`;
        document.getElementById('stepsList').prepend(item);
    }

    updateStepControls() {
        document.getElementById('prevStep').disabled = this.currentStepIndex <= 0;
        document.getElementById('nextStep').disabled = this.isDone && this.currentStepIndex >= this.steps.length - 1;
        document.getElementById('fastForward').disabled = this.isDone && this.currentStepIndex >= this.steps.length - 1;
    }

    togglePlay() {
        this.isPlaying ? this.stopPlay() : this.startPlay();
    }

    startPlay() {
        this.isPlaying = true;
        document.getElementById('playIcon').innerHTML = '<path fill="currentColor" d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
        this.playInterval = setInterval(() => this.nextStep(), 1500);
    }

    stopPlay() {
        this.isPlaying = false;
        document.getElementById('playIcon').innerHTML = '<path fill="currentColor" d="M8 5v14l11-7z"/>';
        clearInterval(this.playInterval);
    }

    loadExample() {
        if (this.currentMode === 'nfa-dfa') {
            document.getElementById('states').value = 'q0, q1, q2';
            document.getElementById('alphabet').value = '0, 1';
            document.getElementById('startState').value = 'q0';
            document.getElementById('finalStates').value = 'q2';
            document.getElementById('transitions').value = 'q0,0,q0\nq0,0,q1\nq0,1,q0\nq1,1,q2\nq2,0,q2';
        } else if (this.currentMode === 'enfa-nfa') {
            document.getElementById('states').value = 'A, B, C';
            document.getElementById('alphabet').value = '0, 1';
            document.getElementById('startState').value = 'A';
            document.getElementById('finalStates').value = 'C';
            document.getElementById('transitions').value = 'A,ε,B\nB,0,B\nB,ε,C\nC,1,C';
        } else if (this.currentMode === 'regex-nfa') {
            document.getElementById('regex').value = '(a|b)*abb';
        }
        this.handleVisualizeInput();
    }

    clearAll() {
        ['states', 'alphabet', 'startState', 'finalStates', 'transitions', 'regex'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        this.inputCy.elements().remove();
        this.outputCy.elements().remove();
        document.getElementById('stepsList').innerHTML = '<p class="empty-msg">Initialize input to see algorithm steps here.</p>';
        document.getElementById('vizOverlay').classList.remove('hidden');
        document.getElementById('startConversion').disabled = true;
        this.stopPlay();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new AutomataVisualizer();
});
