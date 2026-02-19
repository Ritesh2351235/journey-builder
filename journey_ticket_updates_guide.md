# How Ticket Updates Work in Gelato (Junior Developer Guide)

Think of ticket updates as a **domino chain**. Something happens in your app (like completing a task) -> that triggers a chain of events -> and at the end, Zendesk gets updated (tags added, comments posted, status changed).

This guide traces through the **Tasks app** first (the existing reference), then shows exactly what we'd build for **Journeys**.

---

## Table of Contents

1. [The Big Picture](#the-big-picture)
2. [Step 1: Something Happens (The Trigger)](#step-1-something-happens-the-trigger)
3. [Step 2: Look Up What To Do (Ticket Update Definitions)](#step-2-look-up-what-to-do-ticket-update-definitions)
4. [Step 3: Fill In The Blanks (Liquid Rendering)](#step-3-fill-in-the-blanks-liquid-rendering)
5. [Step 4: Process and Queue (TicketUpdateProcessor)](#step-4-process-and-queue-ticketupdateprocessor)
6. [Step 5: Send to Zendesk (The Pipeline)](#step-5-send-to-zendesk-the-pipeline)
7. [Complete Flow Diagram](#complete-flow-diagram)
8. [Journey Builder: What We Build](#journey-builder-what-we-build)
9. [Journey Files Reference](#journey-files-reference)
10. [Journey Flow Example](#journey-flow-example)

---

## The Big Picture

5 steps, every time:

```
STEP 1          STEP 2              STEP 3           STEP 4            STEP 5
Something  ->  "What should    ->  "Fill in the  ->  "Queue it    ->  "Send to
happens        we do when         blanks in        up nicely"      Zendesk"
               this happens?"     the template"

Task gets      Look up the        Render Liquid    Create a         Zendesk API
completed      ticket_update      templates with   Request ->       updates the
               definitions        real data         Group -> Batch   ticket
               (stored as JSON)   (via Drops)
```

---

## Step 1: Something Happens (The Trigger)

When an agent clicks "complete" on a task in Zendesk, here's what fires:

**File: `app/tasks/services/task.rb`**

```ruby
def mark_completed(installation, installation_user, client_id, task, completed)
  # 1. Create an event processor (it knows the ticket + installation)
  event_processor = TasksEventProcessor.new(task.ticket_id, installation, installation_user)

  # 2. Take a "snapshot" (saves counts like "3 tasks remaining" BEFORE changes)
  event_processor.snapshot do
    # 3. Update the task in the database
    task.update!(completed_at: Time.now.utc, ...)

    # 4. Tell the event processor: "hey, a task was completed!"
    event_processor.handle_task_completion_events(task)
  end
end
```

### Why the snapshot?

Because Liquid templates might say `{{ticket.remaining_tasks.size}}`. If we check AFTER completing, it might say 0. But the snapshot lets us compare before/after -- "was this the LAST task?"

---

## Step 2: Look Up What To Do (Ticket Update Definitions)

The event processor asks: "Does this installation have any rules for what to do when a task is completed?"

**File: `app/tasks/tasks_event_processor.rb`**

```ruby
def handle_task_completion_events(task)
  # Which events just happened?
  events = task.completed?
    ? [TASK_COMPLETED, STATUS_CHANGED, TASK_ANY_CHANGE]
    : [TASK_UNCOMPLETED, STATUS_CHANGED, TASK_ANY_CHANGE]

  # Look up the rules for these events
  updates = process_events(task, task.task_group, events)

  # Send the updates
  send_ticket_updates(task, task.task_group, updates)
end
```

### Where are the rules stored?

In a JSON column called `ticket_update_definitions` on settings/definition models:

```ruby
# On Tasks::TasksSettings         (global rules for all tasks)
# On Tasks::TaskListDefinition    (rules for a specific task list)
# On Tasks::TaskDefinition        (rules for a specific task type)
```

### Example JSON stored in the database

```json
{
  "task_completed": {
    "additional_tags_list": "task_done_{{task.name}}",
    "comment_body": "Task '{{task.name}}' was completed by {{current_user.name}}",
    "comment_public": "0",
    "status": "pending"
  },
  "task_list_completed": {
    "additional_tags_list": "all_tasks_done",
    "status": "solved"
  }
}
```

**Read it like this:** "When `task_completed` fires -> add a tag, post a private comment, and set status to pending."

### The Three-Level Lookup

The processor checks three levels (most specific wins):

```
Global settings  ->  Task List Definition  ->  Task Definition
(all tasks)         (this list's tasks)       (this specific task type)
```

### Event Constants

**File: `app/tasks/tasks_events.rb`**

```ruby
STATUS_CHANGED       = 'task_status_changed'.freeze
TASKS_COMPLETED      = 'tasks_completed'.freeze
TASKS_UNCOMPLETED    = 'tasks_uncompleted'.freeze
TASK_COMPLETED       = 'task_completed'.freeze
TASK_UNCOMPLETED     = 'task_uncompleted'.freeze
TASK_CREATED         = 'task_created'.freeze
TASK_DELETED         = 'task_deleted'.freeze
TASK_LIST_COMPLETED  = 'task_list_completed'.freeze
TASK_LIST_UNCOMPLETED= 'task_list_uncompleted'.freeze
TASK_ANY_CHANGE      = 'task_any_change'.freeze
```

---

## Step 3: Fill In The Blanks (Liquid Rendering)

Now we have a template like `"Task '{{task.name}}' was completed by {{current_user.name}}"`. We need to replace `{{task.name}}` with the actual task name.

This is where **Liquid Drops** come in. A Drop is a wrapper that exposes model data safely to Liquid templates.

### What is a Liquid Drop?

```ruby
# app/liquid/drop/task_drop.rb (simplified)

class Drop::TaskDrop < Liquid::Drop
  def initialize(installation, task_id, task_data = nil)
    super()
    @task = task_data
  end

  # Each public method = a variable available in templates
  def name
    @task&.name || ''           # {{task.name}} -> "Review contract"
  end

  def is_completed
    @task&.completed?           # {{task.is_completed}} -> true
  end

  def completed_by
    # Returns ANOTHER drop! So you can chain: {{task.completed_by.name}}
    Drop::ZendeskUserDrop.new(@installation, user.zendesk_user)
  end
end
```

### How Drops Get Assembled Into a Context

The event processor builds a "dictionary" of available variables:

**File: `app/tasks/tasks_event_processor.rb`**

```ruby
def send_ticket_updates(task, task_group, ticket_updates)
  # Build the "dictionary" of available variables
  liquid = {}
  liquid[:ticket]      = Drop::TicketTasksDrop.new(@installation, @ticket_id)
  liquid[:task]         = Drop::TaskDrop.new(@installation, task.id, task)
  liquid[:task_list]    = Drop::TaskGroupDrop.new(@installation, task_group.id, task_group)
  liquid[:current_user] = Drop::ZendeskUserDrop.new(@installation, zendesk_user_id)

  liquid_data = liquid.deep_stringify_keys  # Liquid needs string keys

  # For each update rule, render with these drops
  ticket_updates.each do |update|
    Ticket.apply_updates_with_liquid(@installation, @ticket_id, update, liquid_data)
  end
end
```

### What Happens During Rendering

```
Template:  "Task '{{task.name}}' was completed by {{current_user.name}}"

Context:   { 'task' => TaskDrop(task_id: 42), 'current_user' => ZendeskUserDrop(user_id: 7) }

Liquid calls: TaskDrop#name       -> "Review contract"
Liquid calls: ZendeskUserDrop#name -> "Sarah Chen"

Result:    "Task 'Review contract' was completed by Sarah Chen"
```

### The Liquid Renderer

**File: `app/liquid/liquid_renderer.rb`**

```ruby
module LiquidRenderer
  def self.parse(markup, data, verify = false)
    template = Liquid::Template.parse(markup)     # Parse the template string
    if template.errors.empty?
      result = template.render!(data)              # Render with context hash
      LiquidResult.new(result)
    else
      LiquidResult.new('', template.errors)
    end
  end
end
```

### All Available Drops in Gelato

Located in `app/liquid/drop/`:

| Category | Drops |
|----------|-------|
| **Ticket** | `TicketDrop`, `TicketSurveyDrop`, `TicketTasksDrop`, `TicketTimersDrop` |
| **User** | `ZendeskUserDrop`, `UserDrop`, `AssigneeDrop` |
| **Tasks** | `TaskDrop`, `TaskGroupDrop`, `KanbanTaskDrop` |
| **Approval** | `ApprovalRequestDrop`, `ApprovalDefinitionDrop`, `ApprovalStepDrop`, `ApprovalApproverDrop` |
| **Survey** | `SurveyDrop`, `SurveyResponseDrop`, `SurveyQuestionDrop`, `SurveyAnswerDrop` |
| **Reference** | `OrganizationDrop`, `GroupDrop`, `BrandDrop`, `CustomStatusDrop` |
| **Other** | `CommentDrop`, `CalendarEventDrop`, `TimerDrop`, `ReminderDrop` |

---

## Step 4: Process and Queue (TicketUpdateProcessor)

The rendered update now looks like:

```ruby
{
  "additional_tags_list" => "task_done_review_contract",
  "comment_body" => "Task 'Review contract' was completed by Sarah Chen",
  "comment_public" => "0",
  "status" => "pending"
}
```

**File: `app/ticket/ticket_update_processor.rb`**

This file does two things:

1. **Normalizes** the payload (converts `additional_tags_list` -> `additional_tags` array, handles special fields)
2. **Routes** to v1 or v2 pipeline based on feature flag

```ruby
def apply_updates_with_liquid(installation, ticket_id, ticket_update, liquid_data)
  additional_tags = []
  remove_tags = []
  status_value = nil

  ticket_update.each do |key, value|
    case key.to_s
    when 'additional_tags_list'
      # Convert "tag1 tag2 tag3" string -> ["tag1", "tag2", "tag3"] array
      additional_tags += TicketTag.convert_to_tag_array(installation, value, liquid_data)

    when 'remove_tags_list'
      remove_tags += TicketTag.convert_to_tag_array(installation, value, liquid_data)

    when 'comment_body', 'comment_html_body'
      # Render Liquid in comment text
      result = LiquidRenderer.parse(value, liquid_data)
      ticket_update[key] = result.liquid if result.valid?

    else
      # Render Liquid in any other field value
      result = LiquidRenderer.parse(value, liquid_data)
      ticket_update[key] = result.liquid if result.valid?
    end
  end

  # Clean up and normalize payload...
  ticket_update['additional_tags'] = additional_tags.uniq if additional_tags.any?
  ticket_update['remove_tags'] = remove_tags.uniq if remove_tags.any?

  # Route to the right pipeline
  if installation.feature_enabled?(:ticket_updates_v2)
    TicketUpdates::Processor.enqueue(installation, ticket_id, ticket_update)
  else
    enqueue_update(installation, ticket_id, ticket_update)  # v1 legacy
  end
end
```

---

## Step 5: Send to Zendesk (The Pipeline)

### V2 Pipeline (modern, what new code should use)

```
Request -> Group -> Batch -> Zendesk API

+------------------------------------------------------------------+
|                                                                   |
|  Request                Group              Batch                  |
|  +----------+          +----------+       +----------+            |
|  | ticket:42 |--+      | ticket:42 |--+   | batch #1  |          |
|  | add tag   |  +----->| merged    |  |   |           |          |
|  +----------+  |      | payload   |  +--->| group:42  |--> Zendesk
|  +----------+  |      +----------+  |   | group:99  |    API    |
|  | ticket:42 |--+                    |   +----------+           |
|  | status   |       +----------+   |                            |
|  +----------+       | ticket:99 |--+                            |
|                      | comment   |                                |
|  +----------+       +----------+                                |
|  | ticket:99 |----------+                                        |
|  | add tag   |                                                    |
|  +----------+                                                    |
|                                                                   |
|  Multiple requests    Merged per ticket    Max 100 tickets/batch  |
+------------------------------------------------------------------+
```

### Why this complexity?

- Zendesk has **rate limits** (you can't send 100 individual API calls)
- Zendesk has a **batch API** (update up to 100 tickets in one call)
- Multiple events might fire at once (task completed + all tasks completed) -- we merge them

### V2 Step-by-Step

#### 1. Request Creation

**File: `app/services/ticket_updates/processor.rb`**

```ruby
def enqueue(installation, ticket_id, payload)
  # Create a Request record with status: pending
  request = TicketUpdates::Request.create!(
    installation: installation,
    ticket_id: ticket_id,
    raw_payload: payload,
    status: :pending
  )

  # Schedule the planning job (runs 3 seconds later to batch up requests)
  if TicketUpdates::PlanningLock.acquire(installation.id)
    TicketUpdates::PlanBatchJob.set(wait: 3.seconds).perform_later(installation_id: installation.id)
  end
end
```

#### 2. Planning (Grouping & Coalescing)

**File: `app/services/ticket_updates/batch_planner.rb`**

```ruby
def plan_for_installation(installation)
  # Lock all pending requests
  pending_requests = TicketUpdates::Request.pending
                                           .where(installation: installation)
                                           .order(:created_at)
                                           .lock('FOR UPDATE SKIP LOCKED')

  # Merge requests for the same ticket into Groups
  groups = TicketUpdates::GroupBuilder.process_pending_requests(installation, pending_requests)

  # Pack groups into Batches (max 100 tickets per batch)
  batches = TicketUpdates::BatchBuilder.create_batches(installation, groups)

  # Schedule processing for each batch
  batches.each { |batch| TicketUpdates::ProcessBatchJob.perform_later(batch.id) }
end
```

#### 3. Payload Coalescing (Smart Merging)

**File: `app/services/ticket_updates/payload_coalescer.rb`**

When multiple updates target the same ticket, they get merged:

```ruby
# Two updates for ticket 42:
# Update 1: { "additional_tags" => ["phase_2_done"], "status" => "pending" }
# Update 2: { "additional_tags" => ["phase_3_started"], "comment_body" => "Moving on!" }
#
# Merged result:
# { "additional_tags" => ["phase_2_done", "phase_3_started"],
#   "status" => "pending",
#   "comment_body" => "Moving on!" }
```

Rules:
- Tags get merged (union of arrays)
- Comments can only merge if same author and same privacy (public/private)
- Other fields: last write wins
- If comments conflict (different author), they stay as separate requests

#### 4. Batch Processing

**File: `app/services/ticket_updates/batch_processor.rb`**

```ruby
def process_batch(batch_id)
  batch = TicketUpdates::Batch.find(batch_id)

  if single_ticket?(batch)
    # Use single ticket update API (faster)
    response = ZendeskApi.new(batch.installation).update_ticket(ticket_id, payload)
  else
    # Use batch API (up to 100 tickets)
    response = ZendeskApi.new(batch.installation).batch_update_tickets(payload)
    # Returns a job_id -- need to poll for results
  end
end
```

#### 5. Mapping to Zendesk Format

**File: `app/ticket/mapper/ticket_update.rb`**

Converts our internal format to what Zendesk expects:

```ruby
# Internal:
{ "additional_tags" => ["done"], "comment_body" => "Hello", "comment_public" => "0", "status" => "pending" }

# Zendesk format:
{
  "id" => 42,
  "tags" => ["done"],
  "status" => "pending",
  "comment" => {
    "body" => "Hello",
    "public" => false,
    "author_id" => 12345  # defaults to app user
  }
}
```

### V2 Model State Transitions

```
TicketUpdates::Request:  pending -> grouped -> queued -> processing -> succeeded/failed
TicketUpdates::Group:    unassigned -> queued -> processing -> succeeded/failed
TicketUpdates::Batch:    queued -> processing -> succeeded/failed
```

### V1 vs V2 Decision Point

```ruby
# File: app/ticket/ticket_update_processor.rb

if installation.feature_enabled?(:ticket_updates_v2)
  TicketUpdates::Processor.enqueue(installation, ticket_id, ticket_update)   # V2
else
  enqueue_update(installation, ticket_id, ticket_update)                      # V1 legacy
end
```

---

## Complete Flow Diagram

```
Agent clicks "Complete Task" in Zendesk
        |
        v
+------------------------------------------+
| Services::Task.mark_completed()           |  <- app/tasks/services/task.rb
|   creates TasksEventProcessor             |
|   calls event_processor.snapshot { }      |
+-------------------+----------------------+
                    |
                    v
+------------------------------------------+
| TasksEventProcessor                       |  <- app/tasks/tasks_event_processor.rb
|   .handle_task_completion_events(task)    |
|                                           |
|   1. events = [TASK_COMPLETED, ...]       |
|   2. Look up ticket_update_definitions    |
|      from Settings / ListDef / TaskDef    |
|   3. Build Liquid context (drops)         |
|   4. Call Ticket.apply_updates_with_liquid |
+-------------------+----------------------+
                    |
                    v
+------------------------------------------+
| TicketUpdateProcessor                     |  <- app/ticket/ticket_update_processor.rb
|   .apply_updates_with_liquid()            |
|                                           |
|   1. Render each Liquid template          |  <- app/liquid/liquid_renderer.rb
|      using Drop objects                   |  <- app/liquid/drop/*.rb
|   2. Normalize payload                    |
|   3. Route to v2 pipeline                 |
+-------------------+----------------------+
                    |
                    v
+------------------------------------------+
| TicketUpdates::Processor.enqueue()        |  <- app/services/ticket_updates/processor.rb
|   Creates TicketUpdates::Request          |
|   Schedules PlanBatchJob                  |
+-------------------+----------------------+
                    | (Sidekiq job, runs async)
                    v
+------------------------------------------+
| BatchPlanner -> GroupBuilder -> BatchBuilder
|   Merge requests per ticket               |
|   Create batches (max 100 tickets)        |
|   Schedule ProcessBatchJob                |
+-------------------+----------------------+
                    |
                    v
+------------------------------------------+
| BatchProcessor -> Zendesk API             |
|   Convert to Zendesk format              |  <- app/ticket/mapper/ticket_update.rb
|   Call batch_update_tickets()            |
|   Poll for results                       |
+------------------------------------------+
```

---

## Key Files Reference (Existing Infrastructure)

| Component | File Path | Purpose |
|-----------|-----------|---------|
| Event Trigger | `app/tasks/services/task.rb` | Initiates event processing |
| Event Processor | `app/tasks/tasks_event_processor.rb` | Looks up definitions, renders Liquid |
| Event Constants | `app/tasks/tasks_events.rb` | Event name constants |
| Liquid Renderer | `app/liquid/liquid_renderer.rb` | Parses and renders Liquid templates |
| Liquid Result | `app/liquid/liquid_result.rb` | Wraps render result (valid? / errors) |
| Drop: Task | `app/liquid/drop/task_drop.rb` | `{{task.*}}` variables |
| Drop: TaskGroup | `app/liquid/drop/task_group_drop.rb` | `{{task_list.*}}` variables |
| Drop: Ticket+Tasks | `app/liquid/drop/ticket_tasks_drop.rb` | `{{ticket.*}}` with task context |
| Drop: ZendeskUser | `app/liquid/drop/zendesk_user_drop.rb` | `{{current_user.*}}` variables |
| Update Processor | `app/ticket/ticket_update_processor.rb` | Normalizes payload, routes to v1/v2 |
| V2 Enqueue | `app/services/ticket_updates/processor.rb` | Creates Request records |
| V2 Planning | `app/services/ticket_updates/batch_planner.rb` | Plans groups and batches |
| V2 Grouping | `app/services/ticket_updates/group_builder.rb` | Groups requests per ticket |
| V2 Coalescing | `app/services/ticket_updates/payload_coalescer.rb` | Merges payloads intelligently |
| V2 Batching | `app/services/ticket_updates/batch_builder.rb` | Packs groups (max 100/batch) |
| V2 Processing | `app/services/ticket_updates/batch_processor.rb` | Sends to Zendesk API |
| V2 Polling | `app/services/ticket_updates/batch_poller.rb` | Polls async job results |
| Zendesk Mapping | `app/ticket/mapper/ticket_update.rb` | Converts to Zendesk format |

---

## Journey Builder: What We Build

Everything from Step 4 onwards is **shared infrastructure** -- we don't rebuild it. We only build Steps 1-3 for Journeys.

### File 1: Event Constants

**`app/journeys/journeys_events.rb`**

```ruby
module JourneysEvents
  JOURNEY_STARTED           = 'journey_started'.freeze
  JOURNEY_COMPLETED         = 'journey_completed'.freeze
  JOURNEY_PHASE_STARTED     = 'journey_phase_started'.freeze
  JOURNEY_PHASE_COMPLETED   = 'journey_phase_completed'.freeze
  JOURNEY_CARD_COMPLETED    = 'journey_card_completed'.freeze
  JOURNEY_CARD_BLOCKED      = 'journey_card_blocked'.freeze

  ALL_EVENTS = [
    JOURNEY_STARTED, JOURNEY_COMPLETED,
    JOURNEY_PHASE_STARTED, JOURNEY_PHASE_COMPLETED,
    JOURNEY_CARD_COMPLETED, JOURNEY_CARD_BLOCKED
  ].freeze
end
```

### File 2: Journey Drop

**`app/liquid/drop/journey_drop.rb`**

Exposes journey data to Liquid templates. When someone writes `{{journey.name}}`, this is what gets called.

```ruby
class Drop::JourneyDrop < Liquid::Drop
  def initialize(installation, journey_instance)
    super()
    @installation = installation
    @instance = journey_instance
    @definition = journey_instance.journey_definition
  end

  def name
    @definition&.name || ''
  end

  def description
    @definition&.description || ''
  end

  def status
    @instance&.status || ''
  end

  def progress_percentage
    return 0 unless @instance&.progress.is_a?(Hash)
    total = @definition.phase_definitions.count
    return 0 if total.zero?
    completed = @instance.progress.count { |_k, v| v == 'completed' }
    ((completed.to_f / total) * 100).round
  end

  def started_at
    @instance&.started_at&.iso8601
  end

  def completed_at
    @instance&.completed_at&.iso8601
  end
end
```

### File 3: Phase Drop

**`app/liquid/drop/journey_phase_drop.rb`**

Exposes phase data. `{{phase.name}}`, `{{phase.position}}`

```ruby
class Drop::JourneyPhaseDrop < Liquid::Drop
  def initialize(installation, phase_definition, journey_instance = nil)
    super()
    @installation = installation
    @phase = phase_definition
    @instance = journey_instance
  end

  def name
    @phase&.name || ''
  end

  def description
    @phase&.description || ''
  end

  def position
    @phase&.sequence || 0
  end

  def progress_percentage
    total = @phase.card_definitions.count
    return 0 if total.zero?
    return 0 unless @instance

    completed = Journeys::JourneySubmission
      .where(journey_instance: @instance,
             journey_card_definition_id: @phase.card_definitions.select(:id))
      .count
    ((completed.to_f / total) * 100).round
  end

  def cards_count
    @phase.card_definitions.count
  end
end
```

### File 4: Card Drop

**`app/liquid/drop/journey_card_drop.rb`**

Exposes card data. `{{card.title}}`, `{{card.type}}`

```ruby
class Drop::JourneyCardDrop < Liquid::Drop
  def initialize(installation, card_definition, submission = nil)
    super()
    @installation = installation
    @card = card_definition
    @submission = submission
  end

  def title
    @card&.title || ''
  end

  def type
    @card&.card_type || ''
  end

  def status
    @submission ? 'completed' : 'pending'
  end

  def is_required
    @card&.is_required || false
  end

  def completed_at
    @submission&.submitted_at&.iso8601
  end
end
```

### File 5: Event Processor (The Brain)

**`app/journeys/journeys_event_processor.rb`**

Receives events, looks up definitions, assembles drops, triggers updates. This is the equivalent of `TasksEventProcessor`.

```ruby
class JourneysEventProcessor
  include JourneysEvents

  def initialize(ticket_id, installation, installation_user = nil)
    @ticket_id = ticket_id
    @installation = installation
    @installation_user = installation_user
  end

  # Called when a journey instance is started on a ticket
  def handle_journey_started(journey_instance)
    process_and_send(journey_instance, nil, nil, [JOURNEY_STARTED])
  end

  # Called when a journey instance completes (all phases done)
  def handle_journey_completed(journey_instance)
    process_and_send(journey_instance, nil, nil, [JOURNEY_COMPLETED])
  end

  # Called when a phase starts (instance moves to this phase)
  def handle_phase_started(journey_instance, phase_definition)
    process_and_send(journey_instance, phase_definition, nil, [JOURNEY_PHASE_STARTED])
  end

  # Called when all cards in a phase are completed
  def handle_phase_completed(journey_instance, phase_definition)
    process_and_send(journey_instance, phase_definition, nil, [JOURNEY_PHASE_COMPLETED])
  end

  # Called when a single card is submitted
  def handle_card_completed(journey_instance, phase_definition, card_definition)
    process_and_send(journey_instance, phase_definition, card_definition, [JOURNEY_CARD_COMPLETED])
  end

  private

  def process_and_send(journey_instance, phase_definition, card_definition, event_names)
    # Step 2: Look up what to do for these events
    updates = find_updates(journey_instance, phase_definition, event_names)
    return if updates.empty?

    # Step 3: Build the Liquid context (the "dictionary" of available variables)
    liquid_data = build_liquid_context(journey_instance, phase_definition, card_definition)

    # Step 4: Send each update through the shared pipeline
    updates.each do |update|
      Ticket.apply_updates_with_liquid(@installation, @ticket_id, update, liquid_data)
    end
  end

  def find_updates(journey_instance, phase_definition, event_names)
    updates = []
    definition = journey_instance.journey_definition

    event_names.each do |event_name|
      # Check phase-level definitions (each phase can have its own update rules)
      if phase_definition&.ticket_update_definitions&.key?(event_name)
        updates << phase_definition.ticket_update_definitions[event_name]
      end

      # Could also check journey-level definitions if we add that column later
      # if definition.ticket_update_definitions&.key?(event_name)
      #   updates << definition.ticket_update_definitions[event_name]
      # end
    end

    updates.map(&:deep_symbolize_keys)
  end

  def build_liquid_context(journey_instance, phase_definition, card_definition)
    liquid = {}

    # Always available
    liquid[:ticket]  = Drop::TicketDrop.new(@installation, @ticket_id)
    liquid[:journey] = Drop::JourneyDrop.new(@installation, journey_instance)

    # Available when event is phase-related
    if phase_definition
      liquid[:phase] = Drop::JourneyPhaseDrop.new(@installation, phase_definition, journey_instance)
    end

    # Available when event is card-related
    if card_definition
      submission = Journeys::JourneySubmission.find_by(
        journey_instance: journey_instance,
        journey_card_definition: card_definition
      )
      liquid[:card] = Drop::JourneyCardDrop.new(@installation, card_definition, submission)
    end

    # Current user (the agent or end-user who triggered this)
    zendesk_user_id = @installation_user&.user&.zendesk_user
    liquid[:current_user] = Drop::ZendeskUserDrop.new(@installation, zendesk_user_id) if zendesk_user_id

    liquid.deep_stringify_keys
  end
end
```

### File 6: Database Migration

**`db/migrate/XXXXXX_add_ticket_update_definitions_to_journey_phase_definitions.rb`**

The `ticket_update_definitions` JSON lives on the phase definition model:

```ruby
class AddTicketUpdateDefinitionsToJourneyPhaseDefinitions < ActiveRecord::Migration[7.2]
  def change
    add_column :journey_phase_definitions, :ticket_update_definitions, :jsonb, default: {}
  end
end
```

The JSON stored would look like:

```json
{
  "journey_phase_started": {
    "additional_tags_list": "phase_{{phase.position}}_started",
    "comment_body": "Phase '{{phase.name}}' has started for journey '{{journey.name}}'",
    "comment_public": "0"
  },
  "journey_phase_completed": {
    "additional_tags_list": "phase_{{phase.position}}_done",
    "remove_tags_list": "phase_{{phase.position}}_started",
    "status": "pending"
  }
}
```

### File 7: Runtime Engine (The Service Layer)

**`app/journeys/services/journeys_engine.rb`**

The runtime engine that advances journey state and fires events.

```ruby
module Services::JourneysEngine
  class << self
    # Called when an agent starts a journey on a ticket
    def start_journey(installation, installation_user, journey_definition, ticket_id)
      first_phase = journey_definition.phase_definitions.order(:sequence).first

      instance = Journeys::JourneyInstance.create!(
        installation: installation,
        journey_definition: journey_definition,
        zendesk_ticket: ticket_id,
        status: :active,
        started_at: Time.current,
        current_phase_id: first_phase&.id,
        progress: {}
      )

      # Fire the events!
      event_processor = JourneysEventProcessor.new(ticket_id, installation, installation_user)
      event_processor.handle_journey_started(instance)
      event_processor.handle_phase_started(instance, first_phase) if first_phase

      { success: true, data: instance.to_dto }
    end

    # Called when an end-user or agent completes a card
    def complete_card(installation, installation_user, instance, card_definition, submitted_data)
      phase = card_definition.journey_phase_definition

      # Record the submission
      submission = Journeys::JourneySubmission.create!(
        journey_instance: instance,
        journey_card_definition: card_definition,
        submitted_data: submitted_data,
        submitted_at: Time.current
      )

      event_processor = JourneysEventProcessor.new(
        instance.zendesk_ticket, installation, installation_user
      )

      # Fire card completed event
      event_processor.handle_card_completed(instance, phase, card_definition)

      # Check: are ALL required cards in this phase now completed?
      if phase_completed?(instance, phase)
        event_processor.handle_phase_completed(instance, phase)
        advance_to_next_phase(instance, phase, event_processor)
      end

      { success: true, data: submission.to_dto }
    end

    private

    def phase_completed?(instance, phase)
      required_cards = phase.card_definitions.where(is_required: true)
      submitted_ids = Journeys::JourneySubmission
        .where(journey_instance: instance)
        .pluck(:journey_card_definition_id)

      (required_cards.pluck(:id) - submitted_ids).empty?
    end

    def advance_to_next_phase(instance, current_phase, event_processor)
      next_phase = instance.journey_definition
        .phase_definitions
        .where('sequence > ?', current_phase.sequence)
        .order(:sequence)
        .first

      if next_phase
        # Move to next phase
        instance.update!(current_phase_id: next_phase.id)
        event_processor.handle_phase_started(instance, next_phase)
      else
        # No more phases -- journey is complete!
        instance.update!(status: :completed, completed_at: Time.current)
        event_processor.handle_journey_completed(instance)
      end
    end
  end
end
```

---

## Journey Files Reference

### New Files to Create

| # | File | Purpose |
|---|------|---------|
| 1 | `app/journeys/journeys_events.rb` | Event name constants |
| 2 | `app/liquid/drop/journey_drop.rb` | `{{journey.*}}` template variables |
| 3 | `app/liquid/drop/journey_phase_drop.rb` | `{{phase.*}}` template variables |
| 4 | `app/liquid/drop/journey_card_drop.rb` | `{{card.*}}` template variables |
| 5 | `app/journeys/journeys_event_processor.rb` | The brain: event -> lookup -> render -> send |
| 6 | `db/migrate/..._add_ticket_update_definitions.rb` | Add JSONB column to phase_definitions |
| 7 | `app/journeys/services/journeys_engine.rb` | Runtime: start journey, complete card, advance phase |
| 8 | `spec/liquid/journey_drop_spec.rb` | Tests for journey drop |
| 9 | `spec/liquid/journey_phase_drop_spec.rb` | Tests for phase drop |
| 10 | `spec/liquid/journey_card_drop_spec.rb` | Tests for card drop |
| 11 | `spec/services/journeys_event_processor_spec.rb` | Tests for event processor |
| 12 | `spec/services/journeys_engine_spec.rb` | Tests for runtime engine |

### Existing Files We Reuse (No Changes Needed)

| File | Why We Reuse It |
|------|----------------|
| `app/liquid/liquid_renderer.rb` | Renders our Liquid templates |
| `app/liquid/drop/ticket_drop.rb` | `{{ticket.*}}` already works |
| `app/liquid/drop/zendesk_user_drop.rb` | `{{current_user.*}}` already works |
| `app/ticket/ticket_update_processor.rb` | Normalizes our payload and routes to v2 |
| `app/services/ticket_updates/processor.rb` | Enqueues our Request |
| `app/services/ticket_updates/batch_planner.rb` | Plans our Groups and Batches |
| `app/services/ticket_updates/group_builder.rb` | Merges our requests per ticket |
| `app/services/ticket_updates/batch_processor.rb` | Sends to Zendesk API |
| `app/ticket/mapper/ticket_update.rb` | Converts to Zendesk format |

### Available Liquid Placeholders for Journeys

| Variable | Example | Source |
|----------|---------|--------|
| `{{journey.name}}` | "Employee Onboarding" | JourneyDrop |
| `{{journey.status}}` | "active" | JourneyDrop |
| `{{journey.progress_percentage}}` | "66" | JourneyDrop |
| `{{journey.started_at}}` | "2026-02-16T10:00:00Z" | JourneyDrop |
| `{{phase.name}}` | "Document Verification" | JourneyPhaseDrop |
| `{{phase.position}}` | "2" | JourneyPhaseDrop |
| `{{phase.progress_percentage}}` | "75" | JourneyPhaseDrop |
| `{{phase.cards_count}}` | "4" | JourneyPhaseDrop |
| `{{card.title}}` | "Upload ID Document" | JourneyCardDrop |
| `{{card.type}}` | "task" | JourneyCardDrop |
| `{{card.status}}` | "completed" | JourneyCardDrop |
| `{{card.is_required}}` | "true" | JourneyCardDrop |
| `{{ticket.id}}` | "12345" | TicketDrop (existing) |
| `{{ticket.subject}}` | "New hire setup" | TicketDrop (existing) |
| `{{current_user.name}}` | "Sarah Chen" | ZendeskUserDrop (existing) |
| `{{current_user.email}}` | "sarah@company.com" | ZendeskUserDrop (existing) |

---

## Journey Flow Example

### Scenario: End-user completes the last card in Phase 2 of a 3-phase journey

```
End-user submits survey card in portal
        |
        v
Services::JourneysEngine.complete_card(installation, user, instance, survey_card, data)
        |
        +-- Creates JourneySubmission record
        |
        +-- Fires JOURNEY_CARD_COMPLETED
        |   |
        |   v
        |   JourneysEventProcessor.handle_card_completed(instance, phase_2, survey_card)
        |   |
        |   +-- Looks up phase_2.ticket_update_definitions["journey_card_completed"]
        |   |   -> { "comment_body": "Card '{{card.title}}' completed in {{phase.name}}" }
        |   |
        |   +-- Builds drops:
        |   |   { journey: JourneyDrop, phase: PhaseDrop, card: CardDrop, ticket: TicketDrop }
        |   |
        |   +-- Renders: "Card 'Customer Survey' completed in Verification"
        |   |
        |   +-- Calls Ticket.apply_updates_with_liquid() -> v2 pipeline -> Zendesk
        |
        +-- Checks: all required cards in Phase 2 done? -> YES
        |
        +-- Fires JOURNEY_PHASE_COMPLETED
        |   |
        |   v
        |   Looks up phase_2.ticket_update_definitions["journey_phase_completed"]
        |   -> { "additional_tags_list": "phase_2_done", "remove_tags_list": "phase_2_started" }
        |   -> Renders and sends to pipeline
        |
        +-- advance_to_next_phase() -> Phase 3 exists
        |
        +-- Updates instance.current_phase_id = phase_3.id
        |
        +-- Fires JOURNEY_PHASE_STARTED
            |
            v
            Looks up phase_3.ticket_update_definitions["journey_phase_started"]
            -> { "additional_tags_list": "phase_3_started", "status": "open" }
            -> Renders and sends to pipeline


Result: 3 ticket updates are queued
  -> merged by v2 pipeline
  -> sent as ONE batch to Zendesk:

  Tags added:   phase_2_done, phase_3_started
  Tags removed: phase_2_started
  Comment:      "Card 'Customer Survey' completed in Verification" (private)
  Status:       open
```

---

## Debugging Checklist

When troubleshooting ticket updates:

1. **Verify feature flag**: `installation.feature_enabled?(:ticket_updates_v2)`
2. **Check definitions exist**: Query the model's `ticket_update_definitions` JSON column
3. **Validate Liquid templates**: Test rendering with actual data in Rails console
4. **Check Drops expose data**: Verify drops have public methods matching template variables
5. **Monitor job queue**: Check Sidekiq for pending jobs
6. **Check database records**:
   - V2: `ticket_update_requests`, `ticket_update_groups`, `ticket_update_batches` tables
   - V1: `ticket_updates` table
7. **Review error logs**: Check for `Error.ticket_update_error` entries
8. **Rate limiting**: Check `TicketUpdates::RateLimitBudget` if seeing rate limit errors
9. **Zendesk API response**: Examine actual API response in error context
