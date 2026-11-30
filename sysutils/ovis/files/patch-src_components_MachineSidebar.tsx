--- src/components/MachineSidebar.tsx.orig	2026-11-28 00:00:00 UTC
+++ src/components/MachineSidebar.tsx
@@ -115,21 +115,29 @@ export function MachineSidebar(props: Props) {
     return next;
   }), []);
-  const loneHost = props.machines.length === 1 && props.machines[0]!.kind === "local" ? props.machines[0]!.id : null;
+  const visibleMachines = useMemo(
+    () => props.machines.filter((machine) => machine.kind === "local" || machine.state === "connected" || Boolean(machine.action_required) || Boolean(machine.updating)),
+    [props.machines],
+  );
+  const offlineMachines = useMemo(
+    () => props.machines.filter((machine) => machine.kind !== "local" && machine.enabled && machine.state !== "connected" && !machine.action_required && !machine.updating),
+    [props.machines],
+  );
+  const loneHost = visibleMachines.length === 1 && visibleMachines[0]!.kind === "local" ? visibleMachines[0]!.id : null;

   const exitToPcs = useMemo(() => pcListExit({ nativeApp: inNativeApp(), relayShell: shellMode() === "relay", pathname: window.location.pathname }), []);
   const drawerWidth = useMediaQuery(DRAWER_QUERY);
   const pagePcs = useShellPcs(exitToPcs === "shell", drawerWidth ? props.drawerOpen === true : true);
   const listedPcs = props.allMachines ?? props.machines;
   const [accountRows, setAccountRows] = useState<readonly string[]>([]);
   const shellPcs = useMemo(() => ({ ...pagePcs, pcs: unlistedShellPcs(pagePcs.pcs, listedPcs, accountRows) }), [pagePcs, listedPcs, accountRows]);
   // the account's rows stand in for this device's own links while those PCs are added: they open them as the links do
   const ownLinks = useMemo(() => new Set(pagePcs.pcs.map((pc) => pc.server_id)), [pagePcs.pcs]);
   // the lone host goes unnamed only while it is drawn without its header: beside other PCs its name is shown, and found
   const headerless = loneHost !== null && shellPcs.pcs.length === 0;
   const unnamed = useMemo(() => new Set(headerless ? [loneHost] : []), [headerless, loneHost]);
-  const filter = useMemo(() => sidebarFilter(query, props.machines, { machineId: props.selectedMachineId, paneId: props.selectedPaneId }, t, branchLabels, unnamed), [query, props.machines, props.selectedMachineId, props.selectedPaneId, t, branchLabels, unnamed]);
+  const filter = useMemo(() => sidebarFilter(query, visibleMachines, { machineId: props.selectedMachineId, paneId: props.selectedPaneId }, t, branchLabels, unnamed), [query, visibleMachines, props.selectedMachineId, props.selectedPaneId, t, branchLabels, unnamed]);
   const filterView = useMemo(() => ({ filter, reportBranches }), [filter, reportBranches]);
   // the field offers the labels the rows show, as the browser's own suggestions: nothing typed is kept
-  const suggestions = useMemo(() => filterSuggestions(props.machines, branchLabels, unnamed), [props.machines, branchLabels, unnamed]);
+  const suggestions = useMemo(() => filterSuggestions(visibleMachines, branchLabels, unnamed), [visibleMachines, branchLabels, unnamed]);
   const { settings } = useSettings();
   const shell = useRef<HTMLDivElement>(null);
@@ -255,27 +263,49 @@ export function MachineSidebar(props: Props) {
   useEffect(() => { if (!drawerOpen) { setQuery(""); setFilterAsked(false); } }, [drawerOpen]);
   const loadingWords = useAnnouncedText(props.machines.length === 0 ? t("Loading PCs…") : null);
-  const unanswered = props.machines.some((machine) => machine.snapshot === null);
-  const noMatchWords = useAnnouncedText(filter.active && filter.matches === 0 && props.machines.length > 0 ? `${t(unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
-  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={props.machines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => t(STATE_WORD[machine.state])} watching={props.watching} onSelect={props.onSelect} />;
+  const unanswered = visibleMachines.some((machine) => machine.snapshot === null);
+  const noMatchWords = useAnnouncedText(filter.active && filter.matches === 0 && visibleMachines.length > 0 ? `${t(unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
+  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={visibleMachines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => t(STATE_WORD[machine.state])} watching={props.watching} onSelect={props.onSelect} />;
+  const offlineRecheck = useRecheck(
+    "offline-pcs",
+    async () => {
+      await Promise.allSettled(offlineMachines.map((machine) => askMachineRetry(machine.id)));
+    },
+    offlineMachines.length > 0,
+  );
   return <SidebarActivityProvider value={activity}><SidebarFilterProvider value={filterView}><div ref={shell} className={`sidebar-shell${order === "agents" ? " is-agents-first" : ""}`} onBlur={onSidebarBlur} onKeyDown={stepRows}>
     {filterShown && <div className="sidebar-filter" role="search" aria-label={t("Filter workspaces and agents")}>
       <Search className="sidebar-filter-glass" aria-hidden="true" />
       <input ref={filterInput} id={filterId} className="input sidebar-filter-input" type="search" value={query} aria-label={t("Filter workspaces and agents")} placeholder={t("Filter workspaces and agents")} list={suggestionsId} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setQuery(event.target.value)} onKeyDown={onFilterKeyDown} />
       <datalist id={suggestionsId}>{suggestions.map((label) => <option key={label} value={label} />)}</datalist>
       {query !== "" ? <button type="button" className="sidebar-filter-clear" aria-label={t("Clear filter")} title={t("Clear filter")} onClick={clearFilter}><X aria-hidden="true" /></button>
         : closable && <button type="button" className="sidebar-filter-clear" aria-label={t("Close filter")} title={t("Close filter")} onClick={closeFilter}><X aria-hidden="true" /></button>}
     </div>}
     {settings.agentGroups && agentList}
     {settings.agentGroups && <SidebarSplit shell={shell} order={order} split={splits[order]} controls={agentsListId} onSplit={changeSplit} onFold={foldSections} />}
     <section className="pcs-sidebar" aria-label={t("PCs")}>
       <div ref={machineList} className="machine-list" id={listId} aria-label={t("PCs and workspaces")}>
         <p className={noMatchWords === null ? "visually-hidden" : "tree-state sidebar-filter-empty"} role="status">{noMatchWords}</p>
-        {props.machines.map((machine) => <MachineGroup key={machine.id} {...props} watching={props.watching || machine.view_only === true} machine={machine} headerless={headerless && machine.id === loneHost} canHide={canHideMachine(roster, hiddenIds, machine.id)} onHide={() => hideMachine(machine.id)} />)}
+        {visibleMachines.map((machine) => <MachineGroup key={machine.id} {...props} watching={props.watching || machine.view_only === true} machine={machine} headerless={headerless && machine.id === loneHost} canHide={canHideMachine(roster, hiddenIds, machine.id)} onHide={() => hideMachine(machine.id)} />)}
         {/* a driving window on any PC, the phone app and the hosted shell too: the account's PCs this PC does not list yet, added to it one by one */}
         {!props.watching && <SidebarAccountPcs machines={roster} hidden={filter.active} onAdded={props.actions.connectPc} onListed={setAccountRows} openable={ownLinks} />}
         <p className={loadingWords === null ? "visually-hidden" : "tree-state"} role="status">{loadingWords}</p>
         {/* the hosted app on a PC's page: the other PCs this device opens, a tap away (ShellPcs.tsx) */}
         {exitToPcs === "shell" && <ShellPcs {...shellPcs} />}
+        {!props.watching && offlineMachines.length > 0 && !filter.active && (
+          <div className="machine-offline-retry">
+            <button
+              type="button"
+              className="btn btn-ghost machine-offline-retry-btn"
+              aria-disabled={offlineRecheck.checking || undefined}
+              aria-busy={offlineRecheck.checking || undefined}
+              title={offlineMachines.map((machine) => machine.name).join(", ")}
+              onClick={() => { if (!offlineRecheck.checking) offlineRecheck.check(); }}
+            >
+              <RefreshCw size={12} aria-hidden="true" />
+              <span>{offlineRecheck.checking ? t("Checking…") : offlineMachines.length === 1 ? `Reconnect ${offlineMachines[0]!.name}` : `Reconnect (${offlineMachines.length})`}</span>
+            </button>
+          </div>
+        )}
       </div>
       {/* part of the PC section, so the split below measures it with the PCs (SidebarSplit.tsx) */}
       {props.afterPcs}
