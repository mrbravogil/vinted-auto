# Automation plan for Vinted sellers

The goal of `vinted-auto` is to assist a clothing seller with preparing photos, creating product listings, loading text into Vinted, and managing drafts. Publishing products and sending messages will always remain subject to human confirmation.

## Expected outcome

The ideal flow will be:

1. The seller selects the photos of a garment.
2. The application proposes edits and generates optimized versions.
3. The seller enters or confirms the basic product data.
4. The application generates a complete, editable listing.
5. The draft is saved locally.
6. A Firefox extension completes the open form in Vinted.
7. The seller reviews the listing and decides whether to publish it.

## Principles

- **Human confirmation:** the tool will not publish products or send messages automatically.
- **Protected session:** the extension will use the session already open in Firefox, without reading or exporting cookies or passwords.
- **Local data:** drafts and processed photos will be stored locally by default.
- **Honest editing:** photo improvements must not hide defects or deceptively alter the garment's color or condition.
- **Gradual automation:** each stage must work manually and be verifiable before adding artificial intelligence.
- **Change tolerance:** the Vinted integration must detect changes in forms and stop safely if a field is no longer recognized.

## Product scope

| Area | Planned automation | Action reserved for the user |
|---|---|---|
| Photos | Cropping, framing, lighting, background, resizing, and quality control | Approve the final images |
| Product listing | Generate a title, description, and suggested attributes | Confirm that the data is correct |
| Drafts | Save, edit, duplicate, and archive listings locally | Choose which draft to use |
| Vinted | Complete the form open in Firefox | Press `Publicar` |
| Messages | Prepare replies and templates | Press `Enviar` |

## Initial architecture

### Local application

It will be the main source for drafts and will contain:

- Local garment catalog.
- Original and processed photos.
- Product listing editor.
- Title and description templates.
- Status of each draft.
- Revision history and validation-error history.

### Firefox extension

It will act only on pages at `https://www.vinted.es/` and will allow:

- Detecting the product creation or editing form.
- Receiving a selected draft from the local application.
- Completing recognized fields.
- Reporting which fields it could not complete.
- Preparing a reply inside a conversation.
- Stopping before publishing or sending.

The extension will not request permissions for cookies, passwords, global history, or traffic interception.

### Draft model

Each product will have, at minimum:

- Local identifier.
- Status: `nuevo`, `en edición`, `listo para revisar`, `cargado en Vinted`, `publicado`, or `archivado`.
- Original and processed photos.
- Title.
- Description.
- Category and subcategory.
- Brand.
- Size.
- Condition.
- Colors.
- Materials.
- Proposed price and confirmed price.
- Two measurements in centimeters, with their meaning.
- Package size: small, medium, large, or large and heavy.
- Indication that the buyer pays the shipping costs.
- Defects or details that must be disclosed.
- Private notes.
- Creation date and last-modified date.

## Development phases

### Phase 1 — Local drafts

First build a base independent of Vinted.

- [ ] Define the draft format.
- [ ] Create, edit, duplicate, and archive a product.
- [ ] Attach and order photos.
- [ ] Validate required fields.
- [ ] Export and import a draft without losing information.

**Acceptance criterion:** a complete product can be prepared and kept locally without opening Vinted.

### Phase 2 — Photo editing

Create a non-destructive flow that always preserves the original images.

- [ ] Correct orientation.
- [ ] Crop and center the garment.
- [ ] Adjust exposure, contrast, and white balance.
- [ ] Make the background uniform or remove it without modifying the garment.
- [ ] Resize and compress for the web.
- [ ] Detect blurry, dark, or duplicate photos.
- [ ] Compare the original and the result before approving it.
- [ ] Process several photos of the same garment.

**Acceptance criterion:** the user can approve or discard each edit, and the original is never overwritten.

### Phase 3 — Listing generation

Turn confirmed data and photos into an editable listing.

- [ ] Propose a clear, consistent title.
- [ ] Generate a structured description.
- [ ] Suggest category, brand, size, color, material, and condition.
- [ ] Include declared measurements and defects.
- [ ] Detect contradictions or missing information.
- [ ] Propose a price without changing it automatically.
- [ ] Allow templates by garment type.

**Acceptance criterion:** no suggestion is considered confirmed until the user reviews it.

### Phase 4 — Firefox extension

Integrate drafts with the user's normal session while avoiding automated login.

- [ ] Create a Firefox-compatible extension.
- [ ] Limit permissions to the necessary Vinted pages.
- [ ] Detect the product creation page.
- [ ] First complete simple text fields.
- [ ] Complete selectors such as category, brand, size, condition, color, and material.
- [ ] Complete the two measurements in centimeters when they are confirmed.
- [ ] Select the confirmed package size.
- [ ] Assist with selecting and uploading photos.
- [ ] Show a summary of completed and pending fields.
- [ ] Stop before `Publicar`.

**Acceptance criterion:** the extension completes a test listing without publishing the product and without accessing credentials or cookies.

### Phase 5 — Reply drafts

Add conversation assistance without automatically sending messages.

- [ ] Create editable templates for frequently asked questions.
- [ ] Read only the visible conversation when the user requests it.
- [ ] Prepare a reply based on the visible context.
- [ ] Insert the reply into the text box.
- [ ] Stop before `Enviar`.
- [ ] Avoid sending conversations to external services by default.

**Acceptance criterion:** the user can review and modify the complete reply before deciding whether to send it.

### Phase 6 — Robustness and maintenance

- [ ] Detect changes in Vinted's structure.
- [ ] Avoid completing fields when identification is uncertain.
- [ ] Log errors without saving sensitive information.
- [ ] Add tests for representative forms.
- [ ] Allow immediately disabling all Vinted integration.
- [ ] Document installation, permissions, recovery, and uninstallation.

## First minimum viable version

The first deliverable version will include:

1. Local product drafts.
2. Photo selection and ordering.
3. Basic non-destructive edits.
4. Editable title and description generation through rules and templates.
5. Temporary Firefox extension.
6. Assisted loading of text into the Vinted form.
7. Manual confirmation before publishing.

The following are outside the first version:

- Automated login.
- Automatic publishing.
- Automatic sending of messages.
- Automatic acceptance of offers.
- Bulk extraction of products or prices.
- CAPTCHA, antibot-control, or Vinted-restriction circumvention.
- Use of customer conversations to train models.

## Pending decisions

Before implementing the corresponding phases, the following must be decided:

- Whether the local application will be web-based, desktop-based, or an interface served only on `localhost`.
- Which tools will be used to process images.
- Whether text suggestions will use rules, a local model, or an external service.
- How the local application and the extension will communicate.
- How long photos, drafts, and conversations will be retained.
- Whether the price will be suggested manually or through permitted comparative information.

## Recommended order

Start with local drafts and photo editing. Then build the extension with a known test listing. Add intelligent text and reply generation only when the basic flow is stable, reviewable, and safe.
