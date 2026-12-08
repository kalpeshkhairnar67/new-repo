package com.laviab.backend.controller.customer;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.AttachmentService;
import com.laviab.backend.service.support.SupportStorageService;
import org.springframework.core.io.Resource; import org.springframework.http.*; import org.springframework.security.core.Authentication; import org.springframework.web.bind.annotation.*; import org.springframework.web.multipart.MultipartFile; import java.util.Map;
@RestController @RequestMapping("/api/support")
public class CustomerAttachmentController {
 private final ConversationService conversations; private final AttachmentService attachments; private final SupportStorageService storage;
 public CustomerAttachmentController(ConversationService c,AttachmentService a,SupportStorageService s){conversations=c;attachments=a;storage=s;}
 @PostMapping(value="/conversations/{id}/attachments",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public Map<String,Object> upload(Authentication auth,@PathVariable long id,@RequestPart("file") MultipartFile file){long uid=conversations.userId(auth.getName());var stored=storage.store(file,attachments.folder(id));try{return attachments.register(id,uid,false,file.getOriginalFilename(),stored.key(),stored.contentType(),stored.size());}catch(RuntimeException ex){storage.delete(stored.key());throw ex;}}
 @GetMapping("/attachments/{attachmentId}") public ResponseEntity<Resource> download(Authentication auth,@PathVariable long attachmentId){long uid=conversations.userId(auth.getName());Map<String,Object> a=attachments.get(attachmentId);if(((Number)a.get("customer_id")).longValue()!=uid)throw new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND,"Attachment not found");Resource r=storage.load(String.valueOf(a.get("storage_key")));return ResponseEntity.ok().contentType(MediaType.parseMediaType(String.valueOf(a.get("content_type")))).header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\""+String.valueOf(a.get("original_filename")).replaceAll("[\r\n\"]","_")+"\"").body(r);}
}
