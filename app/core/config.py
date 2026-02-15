# Import Necessary libraries 
from pydantic_settings import BaseSettings 
from urllib.parse import quote_plus 

# Class to hold configuration settings 
class Settings(BaseSettings): 
    mysql_host: str = "127.0.0.1"   
    mysql_port: int = 3306 
    mysql_user: str = "root" 
    mysql_password: str = "raj@123" 

    @property 
    def master_db_url(self) -> str: 
        encoded_password = quote_plus(self.mysql_password) 
        return f"mysql+pymysql://{self.mysql_user}:{encoded_password}@{self.mysql_host}:{self.mysql_port}/master_db" 
    
    @property 
    def mysql_root_url(self) -> str: 
        encoded_password = quote_plus(self.mysql_password) 
        return f"mysql+pymysql://{self.mysql_user}:{encoded_password}@{self.mysql_host}:{self.mysql_port}/" 


settings = Settings()               