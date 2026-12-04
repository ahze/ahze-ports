--- src/components/MachineSidebar.tsx.orig	2026-12-04 22:55:00 UTC
+++ src/components/MachineSidebar.tsx
@@ -128,4 +128,12 @@ export function MachineSidebar(props: Props) {
     if (branches.size === 0) next.delete(machineId); else next.set(machineId, branches);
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
@@ -168,24 +176,24 @@ export function MachineSidebar(props: Props) {
     status: new Map([...(keyPcs?.status ?? []), ...ownStatus]),
     recheck: (serverId: string) => { if (keyPcs && byKey.has(serverId)) keyPcs.recheck(serverId); else pagePcs.recheck(serverId); },
   };
-  const [offMachines, otherMachines] = splitPcRows(props.machines, (machine) => machineAway(machine) !== null);
+  const [offMachines, otherMachines] = splitPcRows(visibleMachines, (machine) => machineAway(machine) !== null);
   const [offLinks, otherLinks] = splitPcRows(shellPcs.pcs, (pc) => shellPcOff(shellPcs.status.get(pc.server_id)));
   const offCount = offMachines.length + offLinks.length;
   const [offOpen, setOffOpen] = useState(false);
   // the account's rows stand in for this device's own links while those PCs are added: they open them as the links do
   const ownLinks = useMemo(() => new Set(pagePcs.pcs.map((pc) => pc.server_id)), [pagePcs.pcs]);
   // two PCs of one name, among the PCs this list draws, are told apart by the start of their relay IDs
   const tails = useMemo(() => nameTails([
-    ...props.machines.map((machine) => ({ key: machine.id, name: machine.name, serverId: machine.relay?.server_id ?? machine.server_id })),
+    ...visibleMachines.map((machine) => ({ key: machine.id, name: machine.name, serverId: machine.relay?.server_id ?? machine.server_id })),
     ...shellPcs.pcs.map((pc) => ({ key: `pc:${pc.server_id}`, name: pc.name ?? "", serverId: pc.server_id })),
     ...accountShown.map((pc) => ({ key: `pc:${pc.server_id}`, name: pc.name, serverId: pc.server_id })),
-  ]), [props.machines, shellPcs.pcs, accountShown]);
+  ]), [visibleMachines, shellPcs.pcs, accountShown]);
   // the lone host goes unnamed only while it is drawn without its header: beside other PCs its name is shown, and found
   // a lost carrier is told on the PC's row, so the lone PC keeps it while it lasts
   const headerless = loneHost !== null && shellPcs.pcs.length === 0 && !props.carrierLost;
   const unnamed = useMemo(() => new Set(headerless ? [loneHost] : []), [headerless, loneHost]);
-  const filter = useMemo(() => sidebarFilter(query, props.machines, { machineId: props.selectedMachineId, paneId: props.selectedPaneId }, t, branchLabels, unnamed), [query, props.machines, props.selectedMachineId, props.selectedPaneId, t, branchLabels, unnamed]);
+  const filter = useMemo(() => sidebarFilter(query, visibleMachines, { machineId: props.selectedMachineId, paneId: props.selectedPaneId }, t, branchLabels, unnamed), [query, visibleMachines, props.selectedMachineId, props.selectedPaneId, t, branchLabels, unnamed]);
   const filterView = useMemo(() => ({ filter, reportBranches }), [filter, reportBranches]);
   // the field offers the labels the rows show, as the browser's own suggestions: nothing typed is kept
-  const suggestions = useMemo(() => filterSuggestions(props.machines, branchLabels, unnamed), [props.machines, branchLabels, unnamed]);
+  const suggestions = useMemo(() => filterSuggestions(visibleMachines, branchLabels, unnamed), [visibleMachines, branchLabels, unnamed]);
   const { settings, update: updateSettings } = useSettings();
@@ -355,20 +363,20 @@ export function MachineSidebar(props: Props) {
   };
   useEffect(() => { if (!drawerOpen) { setQuery(""); setFilterAsked(false); } }, [drawerOpen]);
   const loadingWords = useAnnouncedText(props.machines.length === 0 ? t("Loading PCs…") : null);
-  const unanswered = props.machines.some((machine) => machine.snapshot === null);
+  const unanswered = visibleMachines.some((machine) => machine.snapshot === null);
   // the switch atop the sidebar, when Settings → Appearance turns it on (DESIGN.md): both lists as before, or one of them
   // alone at full height; null while it is off
   const lists = shownSidebarLists(settings);
   const agentsOnly = lists === "agents";
   const workspacesOnly = lists === "workspaces";
   // the + opens the new-tab dialog for the open agent's workspace, the same target as that workspace row's New tab with agent… (explicit,
   // so it also works while the inbox is shown): none while nothing on a connected PC is open, or the device only watches
-  const openMachine = props.machines.find((machine) => machine.id === props.selectedMachineId);
+  const openMachine = visibleMachines.find((machine) => machine.id === props.selectedMachineId);
   const openPane = (openMachine?.snapshot?.panes ?? []).find((pane) => pane.pane_id === props.selectedPaneId);
   const newAgentBlocked = props.watching === true || openPane === undefined || openMachine?.state !== "connected" || openMachine.view_only === true;
   // Agents alone keeps nothing when no agent matched, even if a workspace with no agent did (the open one stays shown)
-  const keptNothing = agentsOnly ? props.machines.every((machine) => sidebarAgents(machine.snapshot).every((entry) => machineFilter(filter, machine.id)?.matchedPanes.has(entry.pane.pane_id) !== true)) : filter.matches === 0;
-  const noMatchWords = useAnnouncedText(filter.active && keptNothing && props.machines.length > 0 ? `${t(agentsOnly ? (unanswered ? "No agents match on the PCs that answered" : "No agents match") : unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
-  const agentCount = props.machines.reduce((count, machine) => count + sidebarAgents(machine.snapshot).length, 0);
+  const keptNothing = agentsOnly ? visibleMachines.every((machine) => sidebarAgents(machine.snapshot).every((entry) => machineFilter(filter, machine.id)?.matchedPanes.has(entry.pane.pane_id) !== true)) : filter.matches === 0;
+  const noMatchWords = useAnnouncedText(filter.active && keptNothing && visibleMachines.length > 0 ? `${t(agentsOnly ? (unanswered ? "No agents match on the PCs that answered" : "No agents match") : unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
+  const agentCount = visibleMachines.reduce((count, machine) => count + sidebarAgents(machine.snapshot).length, 0);
   // a filter reaches into the fold: a PC that is off and matches shows, and the filter hides the rest as anywhere else
   const offShown = offOpen || filter.active;
@@ -398,5 +406,12 @@ export function MachineSidebar(props: Props) {
   ];
   const listChoices = [["all", t("All")], ["workspaces", t("Workspaces|sidebar lists")], ["agents", t("Agents")]] as const;
-  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={props.machines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => t(STATE_WORD[machine.state])} watching={props.watching} onSelect={props.onSelect} tabActions={props.actions} appLayout={props.appLayout} alone={agentsOnly} />;
+  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={visibleMachines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => t(STATE_WORD[machine.state])} watching={props.watching} onSelect={props.onSelect} tabActions={props.actions} appLayout={props.appLayout} alone={agentsOnly} />;
+  const offlineRecheck = useRecheck(
+    "offline-pcs",
+    async () => {
+      await Promise.allSettled(offlineMachines.map((machine) => askMachineRetry(machine.id)));
+    },
+    offlineMachines.length > 0,
+  );
   return <SidebarActivityProvider value={activity}><SidebarFilterProvider value={filterView}><div ref={shell} className={`sidebar-shell${agentsOnly ? " is-agents-only" : workspacesOnly ? " is-workspaces-only" : order === "agents" ? " is-agents-first" : ""}${hideAgentsList ? " is-agents-list-hidden" : ""}`} onBlur={onSidebarBlur} onKeyDown={stepRows}>
     {lists !== null && <div className="sidebar-lists">
@@ -423,16 +438,31 @@ export function MachineSidebar(props: Props) {
     {agentsOnly && keyPcs?.signInAgain && <DesktopSignInAgain key={keyPcs.signInAgain.sign_in_id} session={keyPcs.signInAgain} />}
     {/* a PC waiting for its first Connect has no notice but its row's (machineNotice.ts), out of sight here: it stands above the agents */}
-    {agentsOnly && props.machines.filter((machine) => machine.action_required === "connect").map((machine) => <section key={machine.id} className="sidebar-alone-pc" aria-label={machine.name}>
+    {agentsOnly && visibleMachines.filter((machine) => machine.action_required === "connect").map((machine) => <section key={machine.id} className="sidebar-alone-pc" aria-label={machine.name}>
       <p className="sidebar-alone-pc-name">{machine.name}</p>
       <MachineActionNotice machine={machine} onSetup={props.onSetup} />
     </section>)}
     {!hideAgentsList && (settings.agentGroups || agentsOnly) && !workspacesOnly && agentList}
     {!hideAgentsList && settings.agentGroups && !workspacesOnly && !agentsOnly && <SidebarSplit shell={shell} order={order} split={splits[order]} controls={agentsListId} onSplit={changeSplit} onFold={foldSections} />}
     <section className="pcs-sidebar" aria-label={t("PCs")}>
       <div ref={machineList} className="machine-list" id={listId} aria-label={t("PCs and workspaces")}>
         <p className={noMatchWords === null ? "visually-hidden" : "tree-state sidebar-filter-empty"} role="status">{noMatchWords}</p>
         {pcRows}
         {ownMenu.stopError !== null && <p className="sidebar-inline-error" role="alert">{ownMenu.stopError}</p>}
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
       {!agentsOnly && props.afterPcs}
