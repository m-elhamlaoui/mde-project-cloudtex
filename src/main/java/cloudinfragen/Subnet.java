/**
 */
package cloudinfragen;


/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Subnet</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link cloudinfragen.Subnet#getCidr <em>Cidr</em>}</li>
 *   <li>{@link cloudinfragen.Subnet#getTypeSubnet <em>Type Subnet</em>}</li>
 *   <li>{@link cloudinfragen.Subnet#getAvailabilityZone <em>Availability Zone</em>}</li>
 *   <li>{@link cloudinfragen.Subnet#getVpc <em>Vpc</em>}</li>
 *   <li>{@link cloudinfragen.Subnet#getRouteTable <em>Route Table</em>}</li>
 * </ul>
 *
 * @see cloudinfragen.CloudinfragenPackage#getSubnet()
 * @model
 * @generated
 */
public interface Subnet extends CloudResource {
	/**
	 * Returns the value of the '<em><b>Cidr</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Cidr</em>' attribute.
	 * @see #setCidr(String)
	 * @see cloudinfragen.CloudinfragenPackage#getSubnet_Cidr()
	 * @model required="true"
	 * @generated
	 */
	String getCidr();

	/**
	 * Sets the value of the '{@link cloudinfragen.Subnet#getCidr <em>Cidr</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Cidr</em>' attribute.
	 * @see #getCidr()
	 * @generated
	 */
	void setCidr(String value);

	/**
	 * Returns the value of the '<em><b>Type Subnet</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Type Subnet</em>' attribute.
	 * @see #setTypeSubnet(String)
	 * @see cloudinfragen.CloudinfragenPackage#getSubnet_TypeSubnet()
	 * @model required="true"
	 * @generated
	 */
	String getTypeSubnet();

	/**
	 * Sets the value of the '{@link cloudinfragen.Subnet#getTypeSubnet <em>Type Subnet</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Type Subnet</em>' attribute.
	 * @see #getTypeSubnet()
	 * @generated
	 */
	void setTypeSubnet(String value);

	/**
	 * Returns the value of the '<em><b>Availability Zone</b></em>' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Availability Zone</em>' attribute.
	 * @see #setAvailabilityZone(String)
	 * @see cloudinfragen.CloudinfragenPackage#getSubnet_AvailabilityZone()
	 * @model
	 * @generated
	 */
	String getAvailabilityZone();

	/**
	 * Sets the value of the '{@link cloudinfragen.Subnet#getAvailabilityZone <em>Availability Zone</em>}' attribute.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Availability Zone</em>' attribute.
	 * @see #getAvailabilityZone()
	 * @generated
	 */
	void setAvailabilityZone(String value);

	/**
	 * Returns the value of the '<em><b>Vpc</b></em>' container reference.
	 * It is bidirectional and its opposite is '{@link cloudinfragen.VPC#getSubnets <em>Subnets</em>}'.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Vpc</em>' container reference.
	 * @see #setVpc(VPC)
	 * @see cloudinfragen.CloudinfragenPackage#getSubnet_Vpc()
	 * @see cloudinfragen.VPC#getSubnets
	 * @model opposite="subnets" required="true" transient="false"
	 * @generated
	 */
	VPC getVpc();

	/**
	 * Sets the value of the '{@link cloudinfragen.Subnet#getVpc <em>Vpc</em>}' container reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Vpc</em>' container reference.
	 * @see #getVpc()
	 * @generated
	 */
	void setVpc(VPC value);

	/**
	 * Returns the value of the '<em><b>Route Table</b></em>' reference.
	 * It is bidirectional and its opposite is '{@link cloudinfragen.RouteTable#getSubnets <em>Subnets</em>}'.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Route Table</em>' reference.
	 * @see #setRouteTable(RouteTable)
	 * @see cloudinfragen.CloudinfragenPackage#getSubnet_RouteTable()
	 * @see cloudinfragen.RouteTable#getSubnets
	 * @model opposite="subnets"
	 * @generated
	 */
	RouteTable getRouteTable();

	/**
	 * Sets the value of the '{@link cloudinfragen.Subnet#getRouteTable <em>Route Table</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Route Table</em>' reference.
	 * @see #getRouteTable()
	 * @generated
	 */
	void setRouteTable(RouteTable value);

} // Subnet
