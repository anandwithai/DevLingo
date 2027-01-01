import ManagedSettings
import SwiftUI
import FamilyControls
import DeviceActivity
import WidgetKit

@main
struct DevLingoApp: App {
    var body: some Scene { WindowGroup { Home() } }
}

struct Home: View {
    @Environment(\.scenePhase) private var phase
    @State private var enabled = Policy.enabled
    @State private var selection = Policy.selection
    @State private var picking = false
    @State private var settings = false
    @State private var error = ""
    @State private var snapshot: ProgressSnapshot?
    @State private var failed = false
    @State private var retry = UUID()

    var body: some View {
        VStack(spacing: 0) {
            if failed {
                ContentUnavailableView {
                    Label("Lessons unavailable", systemImage: "wifi.exclamationmark")
                } description: {
                    Text("Check your connection. You can still turn off Focus Lock below.")
                } actions: {
                    Button("Try again") { retry = UUID(); failed = false }
                }
            } else {
                Lessons(failed: $failed, receive: receive).id(retry)
            }
            Button { settings = true } label: {
                HStack {
                    Image(systemName: enabled ? "lock.shield.fill" : "shield")
                    Text("Focus Lock").bold()
                    Spacer()
                    Text(status)
                    Image(systemName: "chevron.up")
                }.padding().frame(maxWidth: .infinity)
            }.background(Color(red: 0.07, green: 0.17, blue: 0.24))
             .foregroundStyle(Color(red: 1, green: 0.76, blue: 0.49))
        }
        .sheet(isPresented: $settings) { panel }
        .onAppear { reconcile() }
        .onChange(of: phase) { _, newPhase in
            if newPhase == .active { reconcile() }
        }
        .onReceive(NotificationCenter.default.publisher(for: .NSCalendarDayChanged)) { _ in reconcile() }
    }

    var status: String {
        if !enabled { return "Off" }
        if Shared.defaults?.string(forKey: "earned") == ProgressSnapshot.dayKey() { return "Unlocked today" }
        return "Active"
    }

    var panel: some View {
        NavigationStack {
            Form {
                Section("Today") {
                    if let s = snapshot, s.valid {
                        Label("\(s.streak) day streak", systemImage: "flame.fill")
                        ProgressView(value: Double(s.finished), total: Double(s.required))
                        Text("\(s.finished) of \(s.required) topics complete")
                    } else { Text("Sign in and open today’s lessons to update progress.") }
                }
                Section {
                    Button("Choose apps (\(selection.applicationTokens.count))") {
                        Task {
                            do {
                                try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
                                picking = true
                                error = ""
                            } catch { self.error = "Allow Screen Time access to choose apps." }
                        }
                    }.disabled(enabled)
                    if enabled {
                        Button("Turn off Focus Lock", role: .destructive) { stop() }
                    } else {
                        Button("Enable Focus Lock") { start() }
                            .disabled(selection.applicationTokens.isEmpty || snapshot?.valid != true)
                    }
                } header: { Text("Focus Lock · " + status) } footer: {
                    Text("Choose individual social apps only. Keep DevLingo, your browser and email accessible. Selected apps stay restricted until you finish every daily topic. Restrictions return on the next day. Turn off here anytime.")
                }
                if !error.isEmpty { Text(error).foregroundStyle(.red) }
            }
            .navigationTitle("Focus Lock")
            .toolbar { Button("Done") { settings = false } }
            .familyActivityPicker(isPresented: $picking, selection: $selection)
        }
    }

    func start() {
        guard AuthorizationCenter.shared.authorizationStatus == .approved,
              let defaults = Shared.defaults else {
            error = "Check Screen Time permission and App Group configuration."
            return
        }
        guard (1...50).contains(selection.applicationTokens.count),
              selection.categoryTokens.isEmpty, selection.webDomainTokens.isEmpty else {
            error = "Select 1 to 50 individual apps. Deselect categories and websites."
            return
        }
        do {
            let data = try JSONEncoder().encode(selection)
            let schedule = DeviceActivitySchedule(intervalStart: DateComponents(hour: 0, minute: 0),
                intervalEnd: DateComponents(hour: 23, minute: 59, second: 59), repeats: true)
            try DeviceActivityCenter().startMonitoring(Policy.name, during: schedule)
            defaults.set(data, forKey: "selection")
            defaults.set(true, forKey: "enabled")
            enabled = true
            error = ""
            Policy.apply()
        } catch { stop(); self.error = "Could not schedule Focus Lock. " + error.localizedDescription }
    }

    func stop() {
        Shared.defaults?.set(false, forKey: "enabled")
        Shared.defaults?.removeObject(forKey: "selection")
        DeviceActivityCenter().stopMonitoring([Policy.name])
        Policy.store.clearAllSettings()
        enabled = false
        selection = FamilyActivitySelection()
        error = ""
    }

    func reconcile() {
        if enabled && AuthorizationCenter.shared.authorizationStatus != .approved { stop() }
        else { Policy.apply() }
        if snapshot?.valid == false { snapshot = nil }
    }

    func receive(_ value: ProgressSnapshot?) {
        snapshot = value
        if value?.complete == true { Shared.defaults?.set(value?.day, forKey: "earned") }
        Policy.apply()
        if Shared.snapshot != value {
            Shared.snapshot = value
            WidgetCenter.shared.reloadTimelines(ofKind: "DevLingoStreak")
        }
    }
}
