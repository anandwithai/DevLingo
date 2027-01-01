import SwiftUI
import WidgetKit

struct Entry: TimelineEntry {
    let date: Date
    let snapshot: ProgressSnapshot?
}
struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry {
        Entry(date: Date(), snapshot: ProgressSnapshot(day: ProgressSnapshot.dayKey(), streak: 7, complete: false, finished: 2, required: 3))
    }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : Entry(date: Date(), snapshot: Shared.snapshot))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date()
        let midnight = Calendar.current.dateInterval(of: .day, for: now)!.end
        let saved = Shared.snapshot
        completion(Timeline(entries: [Entry(date: now, snapshot: saved), Entry(date: midnight, snapshot: saved)], policy: .after(midnight)))
    }
}
struct StreakView: View {
    let entry: Entry
    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Label("DevLingo", systemImage: "flame.fill").font(.headline).foregroundStyle(Color.orange)
            if let s = entry.snapshot {
                let current = s.day == ProgressSnapshot.dayKey(entry.date)
                Text("\(s.streak) \(s.streak == 1 ? "day" : "days")").font(.title2.bold()).minimumScaleFactor(0.65)
                if current {
                    ProgressView(value: Double(s.finished), total: Double(s.required)).tint(.orange)
                    Text(s.complete ? "Streak earned" : "\(s.finished) of \(s.required) topics").font(.caption)
                } else { Text("Last saved · Open to update").font(.caption) }
            } else { Text("Open today’s review").font(.subheadline) }
        }
        .foregroundStyle(.white)
        .containerBackground(Color(red: 0.07, green: 0.17, blue: 0.24), for: .widget)
    }
}
@main
struct StreakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DevLingoStreak", provider: Provider()) { entry in StreakView(entry: entry) }
            .configurationDisplayName("Daily streak")
            .description("Your last saved DevLingo streak and today’s progress.")
            .supportedFamilies([.systemSmall])
    }
}
