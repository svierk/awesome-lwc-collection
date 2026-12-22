# Content Document Table

A generic table to show shared documents from a Salesforce Files library.

**Type:** Component

**Available in:** App Page · Home Page · Record Page · Flow Screen

<img src="../../../../../images/contentDocumentTable/screenshot.webp" alt="Content Document Table" width="800"/>

## Read on Medium

<a href="https://medium.com/capgemini-salesforce-architects/how-to-build-a-content-document-datatable-with-apex-lwc-f68d5367932c">
  <img src="https://miro.medium.com/v2/da:true/resize:fit:1200/0*9UfF0TN57tOqEfWi" alt="How to build a Content Document Datatable with Apex & LWC" width="350"/>
</a>

**[How to build a Content Document Datatable with Apex & LWC](https://medium.com/capgemini-salesforce-architects/how-to-build-a-content-document-datatable-with-apex-lwc-f68d5367932c)**

## Attributes

| Name                 | Type    | Default          | Description                                                                                                                                                                                                                                                      |
| -------------------- | ------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| card-icon            | string  | 'standard:file'  | If show card option is active, the card icon is displayed in the header before the card title. It should contain the SLDS name of the icon. Specify the name in the format 'standard:file' where 'standard' is the category and 'case' the icon to be displayed. |
| card-title           | string  | 'Document Table' | If show card option is active, the card title can include text and is displayed in the header above the table.                                                                                                                                                   |
| folder               | string  | null             | Folder name within Files library.                                                                                                                                                                                                                                |
| library              | string  | 'Documents'      | Files library name.                                                                                                                                                                                                                                              |
| record-id            | string  | null             | If the component is used on a lightning record page, the page sets the property to the id of the current record.                                                                                                                                                 |
| show-card            | boolean | false            | If present, the table is wrapped in a lightning card to fit better into the overall page layout.                                                                                                                                                                 |
| show-delete-action   | boolean | false            | If present, the last column contains a delete file action.                                                                                                                                                                                                       |
| show-download-action | boolean | false            | If present, the last column contains a download file action.                                                                                                                                                                                                     |
| show-view-action     | boolean | false            | If present, the last column contains a view file action.                                                                                                                                                                                                         |

## Usage

```html
<c-content-document-table
  library="Documents"
  folder="Invoices"
  show-card
  show-view-action
  show-download-action
></c-content-document-table>
```

All attributes are also configurable in the Lightning App Builder, so no code is required to use the component.

## Custom Labels

The texts users see are Custom Labels, so they can be translated in Setup with the Translation Workbench. Copy them together with the component.

| Name                                      | Value                  |
| ----------------------------------------- | ---------------------- |
| ContentDocumentTable_Created              | Created                |
| ContentDocumentTable_Delete               | Delete                 |
| ContentDocumentTable_Download             | Download               |
| ContentDocumentTable_ErrorDeletingFile    | Error deleting file    |
| ContentDocumentTable_ErrorDownloadingFile | Error downloading file |
| ContentDocumentTable_FileDeleted          | File deleted           |
| ContentDocumentTable_Loading              | Loading                |
| ContentDocumentTable_Size                 | Size                   |
| ContentDocumentTable_Success              | Success                |
| ContentDocumentTable_Title                | Title                  |
| ContentDocumentTable_View                 | View                   |
| ErrorUtils_UnknownError                   | Unknown error          |

## Component Dependencies

| Name                          | Type | Description                                                                                   |
| ----------------------------- | ---- | --------------------------------------------------------------------------------------------- |
| contentDocumentIcon           | LWC  | Custom datatable cell type to display the appropriate icon based on the file type.            |
| contentDocumentPreview        | LWC  | Custom datatable cell type that is used to display a file preview when clicking on the title. |
| contentDocumentTableExtension | LWC  | Custom extension of the standard LWC datatable to support individual table cell types.        |
| ContentDocumentController     | Apex | Controller class for retrieving content documents from files library.                         |
| ContentDocumentControllerTest | Apex | Test class for ContentDocumentController.                                                     |
| errorUtils                    | LWC  | Shared functions to read error messages and show error toasts.                                |
