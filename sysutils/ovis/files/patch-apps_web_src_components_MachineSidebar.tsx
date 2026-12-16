--- apps/web/src/components/MachineSidebar.tsx.orig	2026-12-16 04:55:00 UTC
+++ apps/web/src/components/MachineSidebar.tsx
@@ -134,7 +134,15 @@ export function MachineSidebar(props: Props) {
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
 
   const [addExit] = useState(() => addPcExit({ nativeApp: inNativeApp(), relayShell: shellMode() === "relay", pathname: window.location.pathname }));
   const page = usePagePcs();
@@ -159,25 +167,25 @@ export function MachineSidebar(props: Props) {
     }));
   });
   const { rowOf: linkRow, ...shellPcs } = useLinkPcs(listedPcs);
-  const [offMachines, otherMachines] = splitPcRows(props.machines, machine => machineRow(machine).word === "off");
+  const [offMachines, otherMachines] = splitPcRows(visibleMachines, machine => machineRow(machine).word === "off");
   const [offLinks, otherLinks] = splitPcRows(shellPcs.pcs, pc => linkRow(pc.server_id).word === "off");
   const offCount = offMachines.length + offLinks.length;
   const [offOpen, setOffOpen] = useState(false);
   // two PCs of one name, among the PCs this list draws, are told apart by the start of their relay IDs
   const tails = useMemo(() => nameTails([
-    ...props.machines.map((machine) => ({ key: machine.id, name: machine.name, serverId: machine.relay?.server_id ?? machine.server_id })),
+    ...visibleMachines.map((machine) => ({ key: machine.id, name: machine.name, serverId: machine.relay?.server_id ?? machine.server_id })),
     ...shellPcs.pcs.map((pc) => ({ key: `pc:${pc.server_id}`, name: pc.name ?? "", serverId: pc.server_id })),
     ...page.accountPcs.map(({ pc }) => ({ key: `pc:${pc.server_id}`, name: pc.name, serverId: pc.server_id })),
-  ]), [props.machines, shellPcs.pcs, page.accountPcs]);
+  ]), [visibleMachines, shellPcs.pcs, page.accountPcs]);
   // the lone host goes unnamed only while it is drawn without its header: beside other PCs its name is shown, and found
   // a lost carrier is told on the PC's row, so the lone PC keeps it while it lasts
   const headerless = loneHost !== null && shellPcs.pcs.length === 0 && !props.carrierLost;
   const unnamed = useMemo(() => new Set(headerless ? [loneHost] : []), [headerless, loneHost]);
   const { settings, update: updateSettings } = useSettings();
   const agentTree = showsWorkspaceTree(settings);
   const firstLines = useSyncExternalStore(subscribeTabLabels, shownTabLabels, shownTabLabels);
   const autoLabels = settings.autoTabNames ? firstLines : EMPTY_TAB_LABELS;
-  const searched = useRosterMachines(props.machines, query !== "");
+  const searched = useRosterMachines(visibleMachines, query !== "");
   const filter = useMemo(() => sidebarFilter(query, searched, { machineId: props.selectedMachineId, paneId: props.selectedPaneId }, t, branchLabels, unnamed, agentTree, autoLabels), [query, searched, props.selectedMachineId, props.selectedPaneId, t, branchLabels, unnamed, agentTree, autoLabels]);
   const filterView = useMemo(() => ({ filter, reportBranches }), [filter, reportBranches]);
   const shell = useRef<HTMLDivElement>(null);
@@ -347,21 +355,21 @@ export function MachineSidebar(props: Props) {
   };
   useEffect(() => { if (!drawerOpen) { setQuery(""); setFilterAsked(false); } }, [drawerOpen]);
   const loadingWords = useAnnouncedText(props.machines.length === 0 ? t("Loading PCs…") : null);
-  const unanswered = props.machines.some((machine) => machine.snapshot === null);
+  const unanswered = visibleMachines.some((machine) => machine.snapshot === null);
   // the switch atop the sidebar, when Settings → Appearance turns it on: both lists as before, or one of them
   // alone at full height; null while it is off
   const lists = shownSidebarLists(settings);
   const agentsOnly = lists === "agents";
   const workspacesOnly = lists === "workspaces";
   // the + opens the new-tab dialog for the open agent's workspace, the same target as that workspace row's New tab with agent… (explicit,
   // so it also works while the inbox is shown): none while nothing on a connected PC is open, or the device only watches
-  const openMachine = props.machines.find((machine) => machine.id === props.selectedMachineId);
+  const openMachine = visibleMachines.find((machine) => machine.id === props.selectedMachineId);
   const openPane = (openMachine?.snapshot?.panes ?? []).find((pane) => pane.pane_id === props.selectedPaneId);
   const newAgentBlocked = props.watching === true || openPane === undefined || openMachine === undefined || !machineOnline(openMachine) || openMachine.view_only === true;
   // Agents alone keeps nothing when no agent matched, even if a workspace with no agent did (the open one stays shown)
-  const keptNothing = agentsOnly ? props.machines.every((machine) => sidebarAgents(machine.snapshot).every((entry) => machineFilter(filter, machine.id)?.matchedPanes.has(entry.pane.pane_id) !== true)) : filter.matches === 0;
-  const noMatchWords = useAnnouncedText(filter.active && keptNothing && props.machines.length > 0 ? `${t(agentsOnly ? (unanswered ? "No agents match on the PCs that answered" : "No agents match") : unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
-  const agentCount = props.machines.reduce((count, machine) => count + sidebarAgents(machine.snapshot).length, 0);
+  const keptNothing = agentsOnly ? visibleMachines.every((machine) => sidebarAgents(machine.snapshot).every((entry) => machineFilter(filter, machine.id)?.matchedPanes.has(entry.pane.pane_id) !== true)) : filter.matches === 0;
+  const noMatchWords = useAnnouncedText(filter.active && keptNothing && visibleMachines.length > 0 ? `${t(agentsOnly ? (unanswered ? "No agents match on the PCs that answered" : "No agents match") : unanswered ? "No workspaces or agents match on the PCs that answered" : "No workspaces or agents match")}\n${t("Try other words, or clear the filter.")}` : null);
+  const agentCount = visibleMachines.reduce((count, machine) => count + sidebarAgents(machine.snapshot).length, 0);
   // a filter reaches into the fold: a PC that is off and matches shows, and the filter hides the rest as anywhere else
   const offShown = offOpen || filter.active;
   // another PC the page opens itself is driven or watched as that PC admitted this device, whatever the page's PC did
@@ -397,7 +405,14 @@ export function MachineSidebar(props: Props) {
     </button>,
   ];
   const listChoices = [["all", t("All")], ["workspaces", t("Workspaces|sidebar lists")], ["agents", t("Agents")]] as const;
-  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={props.machines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => pcWordText(machineRow(machine).word, t)} watching={props.watching} onSelect={props.onSelect} tabActions={props.actions} appLayout={props.appLayout} alone={agentsOnly} />;
+  const agentList = <AgentSidebar key="agents" foldRequest={agentsFold} listId={agentsListId} machines={visibleMachines} selectedMachineId={props.selectedMachineId} selectedPaneId={props.selectedPaneId} stateWord={(machine) => pcWordText(machineRow(machine).word, t)} watching={props.watching} onSelect={props.onSelect} tabActions={props.actions} appLayout={props.appLayout} alone={agentsOnly} />;
+  const offlineRecheck = useRecheck(
+    "offline-pcs",
+    async () => {
+      await Promise.allSettled(offlineMachines.map((machine) => askMachineRetry(machine.id)));
+    },
+    offlineMachines.length > 0,
+  );
   return <SidebarActivityProvider value={activity}><SidebarFilterProvider value={filterView}><div ref={shell} className={`sidebar-shell${agentsOnly ? " is-agents-only" : workspacesOnly ? " is-workspaces-only" : order === "agents" ? " is-agents-first" : ""}${hideAgentsList ? " is-agents-list-hidden" : ""}`} onBlur={onSidebarBlur} onKeyDown={stepRows}>
     {lists !== null && <div className="sidebar-lists">
       <div className="sidebar-lists-options" role="group" aria-label={t("Sidebar lists")}>
@@ -422,15 +437,30 @@ export function MachineSidebar(props: Props) {
     {agentsOnly && <p className={noMatchWords === null ? "visually-hidden" : "tree-state sidebar-filter-empty"} role="status">{noMatchWords}</p>}
     {agentsOnly && signInNotice}
     {/* a PC waiting for its first Connect has no notice but its row's (machineNotice.ts), out of sight here: it stands above the agents */}
-    {agentsOnly && props.machines.filter((machine) => machine.action_required === "connect").map((machine) => <section key={machine.id} className="sidebar-alone-pc" aria-label={machine.name}>
+    {agentsOnly && visibleMachines.filter((machine) => machine.action_required === "connect").map((machine) => <section key={machine.id} className="sidebar-alone-pc" aria-label={machine.name}>
       <p className="sidebar-alone-pc-name">{machine.name}</p>
       <MachineActionNotice machine={machine} onSetup={props.onSetup} />
     </section>)}
     {!hideAgentsList && (settings.agentGroups || agentsOnly) && !workspacesOnly && agentList}
     {!hideAgentsList && settings.agentGroups && !workspacesOnly && !agentsOnly && <SidebarSplit shell={shell} order={order} split={splits[order]} controls={agentsListId} onSplit={changeSplit} onFold={foldSections} />}
     <section className="pcs-sidebar" aria-label={t("PCs")}>
       <div ref={machineList} className="machine-list relative min-h-0 scroll-pb-4 overflow-y-auto overscroll-contain" id={listId} aria-label={t("PCs and workspaces")}>
         <p className={noMatchWords === null ? "visually-hidden" : "tree-state sidebar-filter-empty"} role="status">{noMatchWords}</p>
         {pcRows}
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
     </section>
     {!hideAgentsList && !settings.agentGroups && !workspacesOnly && !agentsOnly && <SidebarSplit shell={shell} order={order} split={splits[order]} controls={listId} onSplit={changeSplit} onFold={foldSections} />}
